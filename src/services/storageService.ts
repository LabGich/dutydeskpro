
import { NativeModules } from 'react-native';

type ExportFolders = {
  rootUri: string;
  reportsUri: string;
  rostersUri: string;
};

type DutyDeskStorageNativeModule = {
  ensureExportFolders: () => Promise<ExportFolders>;
};

const nativeStorage = NativeModules
  .DutyDeskStorage as DutyDeskStorageNativeModule | undefined;

export async function ensureExportFolders(): Promise<ExportFolders> {
  if (!nativeStorage) {
    throw new Error(
      'Storage service is unavailable. Please restart the app.',
    );
  }

  try {
    return await nativeStorage.ensureExportFolders();
  } catch {
    throw new Error(
      'Unable to prepare export folders. Please try again.',
    );
  }
}
