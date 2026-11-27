
import { NativeModules } from 'react-native';

type ExportFolders = {
  rootUri: string;
  reportsUri: string;
  rostersUri: string;
};

type DutyDeskStorageNativeModule = {
  ensureExportFolders: () => Promise<ExportFolders>;
  saveRosterImage: (
    sourceUri: string,
    fileName: string,
  ) => Promise<string>;
};

const nativeStorage = NativeModules
  .DutyDeskStorage as DutyDeskStorageNativeModule | undefined;

function getNativeStorage(): DutyDeskStorageNativeModule {
  if (!nativeStorage) {
    throw new Error(
      'Storage service is unavailable. Please restart the app.',
    );
  }

  return nativeStorage;
}

export async function ensureExportFolders(): Promise<ExportFolders> {
  try {
    return await getNativeStorage().ensureExportFolders();
  } catch {
    throw new Error(
      'Unable to prepare export folders. Please try again.',
    );
  }
}

export async function saveRosterImage(
  sourceUri: string,
  fileName: string,
): Promise<string> {
  try {
    const storage = getNativeStorage();

    // Make sure the user's export folders are ready first.
    await storage.ensureExportFolders();

    return await storage.saveRosterImage(sourceUri, fileName);
  } catch (error) {
    if (
      error instanceof Error &&
      error.message ===
        'Storage service is unavailable. Please restart the app.'
    ) {
      throw error;
    }

    throw new Error(
      'Unable to save the roster image. Please try again.',
    );
  }
}
