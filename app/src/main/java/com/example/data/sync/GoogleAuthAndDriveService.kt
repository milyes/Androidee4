package com.example.data.sync

import android.app.Activity
import android.content.Context
import android.content.IntentSender
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import com.example.BuildConfig
import com.example.data.model.DriveStorageQuota
import com.example.data.model.RemoteDriveFile
import com.google.android.gms.auth.api.identity.AuthorizationRequest
import com.google.android.gms.auth.api.identity.AuthorizationResult
import com.google.android.gms.auth.api.identity.Identity
import com.google.android.gms.common.api.Scope
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.MultipartBody
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.asRequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject
import java.io.File
import java.util.concurrent.TimeUnit
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

class GoogleAuthAndDriveService(private val context: Context) {

    private val client = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(25, TimeUnit.SECONDS)
        .build()

    @Volatile
    private var cachedAccessToken: String? = null

    @Volatile
    private var cachedScopes: List<String> = emptyList()

    sealed class AuthResult {
        data class SignedIn(
            val email: String,
            val displayName: String,
            val accessToken: String?,
            val pendingResolution: IntentSender?,
            val grantedScopes: List<String>
        ) : AuthResult()

        data class Error(val message: String) : AuthResult()
    }

    data class DriveListResult(
        val files: List<RemoteDriveFile>,
        val quota: DriveStorageQuota?
    )

    suspend fun signInWithGoogle(activity: Activity): AuthResult {
        return try {
            val credentialManager = CredentialManager.create(activity)
            val option = GetSignInWithGoogleOption.Builder(BuildConfig.GOOGLE_WEB_CLIENT_ID)
                .build()
            val request = GetCredentialRequest.Builder()
                .addCredentialOption(option)
                .build()

            val response = credentialManager.getCredential(
                context = activity,
                request = request
            )

            val credential = response.credential
            if (credential is CustomCredential &&
                credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
            ) {
                val googleId = GoogleIdTokenCredential.createFrom(credential.data)
                val email = googleId.id
                val name = googleId.displayName ?: email.substringBefore("@")
                requestDriveAuthorization(activity, email, name)
            } else {
                AuthResult.Error("Type d'identifiant Google non reconnu.")
            }
        } catch (e: Exception) {
            AuthResult.Error(e.localizedMessage ?: "Échec Google Credential Manager")
        }
    }

    suspend fun requestDriveAuthorization(
        activity: Activity,
        email: String,
        displayName: String
    ): AuthResult {
        return try {
            val requestedScopes = listOf(
                Scope(SCOPE_DRIVE_METADATA_READONLY),
                Scope(SCOPE_DRIVE_FILE)
            )
            val authRequest = AuthorizationRequest.builder()
                .setRequestedScopes(requestedScopes)
                .build()

            val result = suspendCancellableCoroutine<AuthorizationResult> { cont ->
                Identity.getAuthorizationClient(activity)
                    .authorize(authRequest)
                    .addOnSuccessListener { res -> cont.resume(res) }
                    .addOnFailureListener { err -> cont.resumeWithException(err) }
            }

            if (result.hasResolution()) {
                AuthResult.SignedIn(
                    email = email,
                    displayName = displayName,
                    accessToken = null,
                    pendingResolution = result.pendingIntent?.intentSender,
                    grantedScopes = emptyList()
                )
            } else {
                cachedAccessToken = result.accessToken
                cachedScopes = result.grantedScopes.toList()
                AuthResult.SignedIn(
                    email = email,
                    displayName = displayName,
                    accessToken = result.accessToken,
                    pendingResolution = null,
                    grantedScopes = cachedScopes
                )
            }
        } catch (e: Exception) {
            AuthResult.SignedIn(
                email = email,
                displayName = displayName,
                accessToken = null,
                pendingResolution = null,
                grantedScopes = emptyList()
            )
        }
    }

    fun handleAuthorizationResultIntent(data: android.content.Intent?, activity: Activity): List<String> {
        if (data == null) return emptyList()
        return try {
            val res = Identity.getAuthorizationClient(activity).getAuthorizationResultFromIntent(data)
            cachedAccessToken = res.accessToken
            cachedScopes = res.grantedScopes.toList()
            cachedScopes
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun hasAccessToken(): Boolean = !cachedAccessToken.isNullOrBlank()

    fun hasWriteScope(): Boolean =
        cachedScopes.any { it.contains("drive.file") || it.endsWith("/drive") }

    suspend fun signOut(activity: Activity) {
        cachedAccessToken = null
        cachedScopes = emptyList()
        try {
            CredentialManager.create(activity)
                .clearCredentialState(ClearCredentialStateRequest())
        } catch (_: Exception) {
        }
    }

    suspend fun listDriveFiles(): Result<DriveListResult> = withContext(Dispatchers.IO) {
        val token = cachedAccessToken
        if (token.isNullOrBlank()) {
            return@withContext Result.failure(
                IllegalStateException("Jeton Google Drive OAuth2 absent. Connectez votre compte Google.")
            )
        }

        try {
            val filesReq = Request.Builder()
                .url("https://www.googleapis.com/drive/v3/files?q=trashed%3Dfalse&pageSize=40&orderBy=modifiedTime%20desc&fields=files(id,name,mimeType,size,modifiedTime,webViewLink)")
                .addHeader("Authorization", "Bearer $token")
                .get()
                .build()

            val filesResp = client.newCall(filesReq).execute()
            val filesBody = filesResp.body?.string().orEmpty()
            if (!filesResp.isSuccessful) {
                return@withContext Result.failure(
                    IllegalStateException("Google Drive API HTTP ${filesResp.code}: $filesBody")
                )
            }

            val json = JSONObject(filesBody)
            val arr = json.optJSONArray("files")
            val parsed = mutableListOf<RemoteDriveFile>()
            if (arr != null) {
                for (i in 0 until arr.length()) {
                    val obj = arr.getJSONObject(i)
                    parsed.add(
                        RemoteDriveFile(
                            id = obj.optString("id"),
                            name = obj.optString("name"),
                            sizeBytes = obj.optString("size", "0").toLongOrNull() ?: 0L,
                            modifiedTime = obj.optString("modifiedTime"),
                            mimeType = obj.optString("mimeType", "application/octet-stream"),
                            webViewLink = obj.optString("webViewLink").ifBlank { null }
                        )
                    )
                }
            }

            var quota: DriveStorageQuota? = null
            val aboutReq = Request.Builder()
                .url("https://www.googleapis.com/drive/v3/about?fields=storageQuota(limit,usageInDrive)")
                .addHeader("Authorization", "Bearer $token")
                .get()
                .build()
            client.newCall(aboutReq).execute().use { aboutResp ->
                if (aboutResp.isSuccessful) {
                    val aboutJson = JSONObject(aboutResp.body?.string().orEmpty())
                    val sq = aboutJson.optJSONObject("storageQuota")
                    if (sq != null) {
                        quota = DriveStorageQuota(
                            usageInDriveBytes = sq.optString("usageInDrive", "0").toLongOrNull() ?: 0L,
                            limitBytes = sq.optString("limit", "0").toLongOrNull() ?: 0L
                        )
                    }
                }
            }

            Result.success(DriveListResult(files = parsed, quota = quota))
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun uploadAudioFile(file: File, mimeType: String = "audio/mp4"): Result<RemoteDriveFile> =
        withContext(Dispatchers.IO) {
            val token = cachedAccessToken
            if (token.isNullOrBlank()) {
                return@withContext Result.failure(
                    IllegalStateException("Connectez Google OAuth2 avant de téléverser.")
                )
            }
            if (!hasWriteScope()) {
                return@withContext Result.failure(
                    IllegalStateException("Scope écriture drive.file requis pour l'upload Google Drive.")
                )
            }
            if (!file.exists() || file.length() <= 0L) {
                return@withContext Result.failure(
                    IllegalStateException("Fichier audio local introuvable sur l'appareil.")
                )
            }

            try {
                val metadata = JSONObject().apply {
                    put("name", file.name)
                    put("mimeType", mimeType)
                    put("description", "Audio Sync Hub (Mode Réel)")
                }.toString()

                val body = MultipartBody.Builder()
                    .setType(MultipartBody.FORM)
                    .addPart(
                        metadata.toRequestBody("application/json; charset=utf-8".toMediaType())
                    )
                    .addPart(
                        file.asRequestBody(mimeType.toMediaType())
                    )
                    .build()

                val request = Request.Builder()
                    .url("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,size,mimeType,modifiedTime,webViewLink")
                    .addHeader("Authorization", "Bearer $token")
                    .post(body)
                    .build()

                client.newCall(request).execute().use { resp ->
                    val raw = resp.body?.string().orEmpty()
                    if (!resp.isSuccessful) {
                        return@withContext Result.failure(
                            IllegalStateException("Erreur upload Drive HTTP ${resp.code}: $raw")
                        )
                    }
                    val obj = JSONObject(raw)
                    Result.success(
                        RemoteDriveFile(
                            id = obj.optString("id"),
                            name = obj.optString("name", file.name),
                            sizeBytes = obj.optString("size", file.length().toString()).toLongOrNull() ?: file.length(),
                            modifiedTime = obj.optString("modifiedTime"),
                            mimeType = obj.optString("mimeType", mimeType),
                            webViewLink = obj.optString("webViewLink").ifBlank { null }
                        )
                    )
                }
            } catch (e: Exception) {
                Result.failure(e)
            }
        }

    companion object {
        const val SCOPE_DRIVE_METADATA_READONLY = "https://www.googleapis.com/auth/drive.metadata.readonly"
        const val SCOPE_DRIVE_FILE = "https://www.googleapis.com/auth/drive.file"
    }
}
