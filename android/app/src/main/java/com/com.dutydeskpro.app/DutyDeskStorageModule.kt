
package com.dutydeskpro.app

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import android.database.Cursor
import java.io.File
import java.io.FileInputStream
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.BaseActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import com.facebook.react.bridge.Arguments

class DutyDeskStorageModule(
    private val context: ReactApplicationContext
) : ReactContextBaseJavaModule(context) {

    companion object {
        private const val MODULE_NAME = "DutyDeskStorage"
        private const val REQUEST_CODE = 7412
        private const val PREFS_NAME = "dutydesk_storage"
        private const val TREE_URI_KEY = "documents_tree_uri"
        private const val PNG_MIME_TYPE = "image/png"
    }

    private var pendingPromise: Promise? = null

    private val activityEventListener: ActivityEventListener =
        object : BaseActivityEventListener() {

            override fun onActivityResult(
                activity: Activity,
                requestCode: Int,
                resultCode: Int,
                data: Intent?
            ) {
                if (requestCode != REQUEST_CODE) return

                val promise = pendingPromise ?: return
                pendingPromise = null

                if (resultCode != Activity.RESULT_OK || data?.data == null) {
                    promise.reject(
                        "E_FOLDER_PICKER_CANCELLED",
                        "Folder selection was cancelled."
                    )
                    return
                }

                val treeUri = data.data!!

                try {
                    val flags = data.flags and (
                        Intent.FLAG_GRANT_READ_URI_PERMISSION or
                            Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                    )

                    context.contentResolver.takePersistableUriPermission(
                        treeUri,
                        flags
                    )

                    saveTreeUri(treeUri)

                    val folders = createExportFolders(treeUri)

                    promise.resolve(folders)
                } catch (error: Exception) {
                    promise.reject(
                        "E_STORAGE_SETUP",
                        "Unable to prepare the DutyDeskPro folders.",
                        error
                    )
                }
            }
        }

    init {
        context.addActivityEventListener(activityEventListener)
    }

    override fun getName(): String = MODULE_NAME

    @ReactMethod
    fun ensureExportFolders(promise: Promise) {
        try {
            val savedUri = getSavedTreeUri()

            if (savedUri != null) {
                try {
                    promise.resolve(createExportFolders(savedUri))
                    return
                } catch (_: Exception) {
                    clearSavedTreeUri()
                }
            }

            if (pendingPromise != null) {
                promise.reject(
                    "E_PICKER_ACTIVE",
                    "Folder selection is already in progress."
                )
                return
            }

            val activity = context.currentActivity

            if (activity == null) {
                promise.reject(
                    "E_NO_ACTIVITY",
                    "Unable to open folder selection right now."
                )
                return
            }

            pendingPromise = promise

            val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
                addFlags(
                    Intent.FLAG_GRANT_READ_URI_PERMISSION or
                        Intent.FLAG_GRANT_WRITE_URI_PERMISSION or
                        Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION or
                        Intent.FLAG_GRANT_PREFIX_URI_PERMISSION
                )
            }

            activity.startActivityForResult(intent, REQUEST_CODE)

        } catch (error: Exception) {
            pendingPromise = null
            promise.reject(
                "E_STORAGE_SETUP",
                "Unable to prepare export storage.",
                error
            )
        }
    }

    @ReactMethod
    fun saveRosterImage(
        sourceUri: String,
        fileName: String,
        promise: Promise
    ) {
        var createdDocumentUri: Uri? = null

        try {
            val treeUri = getSavedTreeUri()
                ?: throw IllegalStateException(
                    "Export storage has not been configured."
                )

            val rostersUri = getRostersDirectoryUri(treeUri)
            val safeFileName = sanitiseFileName(fileName)
            val uniqueFileName = getUniqueFileName(
                treeUri,
                rostersUri,
                safeFileName
            )

            createdDocumentUri = DocumentsContract.createDocument(
                context.contentResolver,
                rostersUri,
                PNG_MIME_TYPE,
                uniqueFileName
            ) ?: throw IllegalStateException(
                "Could not create the roster image."
            )

            val source = Uri.parse(sourceUri)

            val inputStream = when (source.scheme) {
                "file" -> {
                    val path = source.path
                        ?: throw IllegalArgumentException(
                            "Invalid image file path."
                        )
                    FileInputStream(File(path))
                }

                "content" -> {
                    context.contentResolver.openInputStream(source)
                        ?: throw IllegalStateException(
                            "Could not read the captured image."
                        )
                }

                else -> throw IllegalArgumentException(
                    "Unsupported image source."
                )
            }

            val outputStream =
                context.contentResolver.openOutputStream(
                    createdDocumentUri,
                    "w"
                ) ?: throw IllegalStateException(
                    "Could not write the roster image."
                )

            inputStream.use { input ->
                outputStream.use { output ->
                    input.copyTo(output)
                    output.flush()
                }
            }

            promise.resolve(uniqueFileName)

        } catch (error: Exception) {
            createdDocumentUri?.let { uri ->
                try {
                    DocumentsContract.deleteDocument(
                        context.contentResolver,
                        uri
                    )
                } catch (_: Exception) {
                    // Ignore cleanup errors.
                }
            }

            promise.reject(
                "E_ROSTER_IMAGE_SAVE",
                "Unable to save the roster image. Please try again.",
                error
            )
        }
    }

    private fun getRostersDirectoryUri(treeUri: Uri): Uri {
        val rootDocumentId =
            DocumentsContract.getTreeDocumentId(treeUri)

        val rootUri = DocumentsContract.buildDocumentUriUsingTree(
            treeUri,
            rootDocumentId
        )

        val dutyDeskUri = findOrCreateDirectory(
            treeUri,
            rootUri,
            "DutyDeskPro"
        )

        return findOrCreateDirectory(
            treeUri,
            dutyDeskUri,
            "Rosters"
        )
    }

    private fun sanitiseFileName(fileName: String): String {
        val cleaned = fileName
            .replace(Regex("[\\\\/:*?\"<>|]"), "_")
            .trim()
            .removeSuffix(".png")

        val baseName = cleaned.ifBlank { "DutyDeskPro_Roster" }

        return "$baseName.png"
    }

    private fun getUniqueFileName(
        treeUri: Uri,
        directoryUri: Uri,
        requestedName: String
    ): String {
        val parentDocumentId =
            DocumentsContract.getDocumentId(directoryUri)

        val childrenUri =
            DocumentsContract.buildChildDocumentsUriUsingTree(
                treeUri,
                parentDocumentId
            )

        val existingNames = mutableSetOf<String>()

        val projection = arrayOf(
            DocumentsContract.Document.COLUMN_DISPLAY_NAME
        )

        val cursor: Cursor? = context.contentResolver.query(
            childrenUri,
            projection,
            null,
            null,
            null
        )

        cursor?.use {
            val nameIndex = it.getColumnIndex(
                DocumentsContract.Document.COLUMN_DISPLAY_NAME
            )

            while (it.moveToNext()) {
                existingNames.add(it.getString(nameIndex))
            }
        }

        if (!existingNames.contains(requestedName)) {
            return requestedName
        }

        val baseName = requestedName.removeSuffix(".png")
        var counter = 1

        while (true) {
            val candidate = "$baseName ($counter).png"

            if (!existingNames.contains(candidate)) {
                return candidate
            }

            counter++
        }
    }

    private fun createExportFolders(treeUri: Uri): WritableMap {
        val rootDocumentId =
            DocumentsContract.getTreeDocumentId(treeUri)

        val rootUri = DocumentsContract.buildDocumentUriUsingTree(
            treeUri,
            rootDocumentId
        )

        val dutyDeskUri = findOrCreateDirectory(
            treeUri,
            rootUri,
            "DutyDeskPro"
        )

        val reportsUri = findOrCreateDirectory(
            treeUri,
            dutyDeskUri,
            "Reports"
        )

        val rostersUri = findOrCreateDirectory(
            treeUri,
            dutyDeskUri,
            "Rosters"
        )

        return Arguments.createMap().apply {
            putString("rootUri", dutyDeskUri.toString())
            putString("reportsUri", reportsUri.toString())
            putString("rostersUri", rostersUri.toString())
        }
    }

    private fun findOrCreateDirectory(
        treeUri: Uri,
        parentUri: Uri,
        directoryName: String
    ): Uri {

        val parentDocumentId =
            DocumentsContract.getDocumentId(parentUri)

        val childrenUri =
            DocumentsContract.buildChildDocumentsUriUsingTree(
                treeUri,
                parentDocumentId
            )

        val projection = arrayOf(
            DocumentsContract.Document.COLUMN_DOCUMENT_ID,
            DocumentsContract.Document.COLUMN_DISPLAY_NAME,
            DocumentsContract.Document.COLUMN_MIME_TYPE
        )

        val cursor: Cursor? = context.contentResolver.query(
            childrenUri,
            projection,
            null,
            null,
            null
        )

        cursor?.use {
            val nameIndex = it.getColumnIndex(
                DocumentsContract.Document.COLUMN_DISPLAY_NAME
            )

            val idIndex = it.getColumnIndex(
                DocumentsContract.Document.COLUMN_DOCUMENT_ID
            )

            val mimeIndex = it.getColumnIndex(
                DocumentsContract.Document.COLUMN_MIME_TYPE
            )

            while (it.moveToNext()) {
                val name = it.getString(nameIndex)
                val mimeType = it.getString(mimeIndex)

                if (
                    name == directoryName &&
                    mimeType == DocumentsContract.Document.MIME_TYPE_DIR
                ) {
                    val documentId = it.getString(idIndex)

                    return DocumentsContract.buildDocumentUriUsingTree(
                        treeUri,
                        documentId
                    )
                }
            }
        }

        return DocumentsContract.createDocument(
            context.contentResolver,
            parentUri,
            DocumentsContract.Document.MIME_TYPE_DIR,
            directoryName
        ) ?: throw IllegalStateException(
            "Could not create folder: $directoryName"
        )
    }

    private fun saveTreeUri(uri: Uri) {
        context.getSharedPreferences(
            PREFS_NAME,
            Context.MODE_PRIVATE
        ).edit()
            .putString(TREE_URI_KEY, uri.toString())
            .apply()
    }

    private fun getSavedTreeUri(): Uri? {
        val saved = context.getSharedPreferences(
            PREFS_NAME,
            Context.MODE_PRIVATE
        ).getString(TREE_URI_KEY, null)

        return saved?.let { Uri.parse(it) }
    }

    private fun clearSavedTreeUri() {
        context.getSharedPreferences(
            PREFS_NAME,
            Context.MODE_PRIVATE
        ).edit()
            .remove(TREE_URI_KEY)
            .apply()
    }
}
