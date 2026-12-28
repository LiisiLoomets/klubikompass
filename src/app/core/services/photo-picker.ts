import { Injectable } from '@angular/core';
import { Camera } from '@capacitor/camera';

@Injectable({
  providedIn: 'root',
})
export class PhotoPickerService {
  async pick(source: 'camera' | 'gallery'): Promise<Blob | null> {
    try {
      const options = {
        quality: 70,
        targetWidth: 1280,
        targetHeight: 1280,
        editable: 'in-app' as const,
      };

      const result =
        source === 'camera'
          ? await Camera.takePhoto(options)
          : (await Camera.chooseFromGallery(options)).results[0];

      if (!result?.webPath) return null;

      const response = await fetch(result.webPath);
      return await response.blob();
    } catch (err: any) {
      if (this.isCancelled(err)) return null;
      throw err;
    }
  }

  private isCancelled(err: any): boolean {
    const code = err?.code;
    return (
      code === 'OS-PLUG-CAMR-0006' ||
      code === 'OS-PLUG-CAMR-0020' ||
      String(err?.message ?? '')
        .toLowerCase()
        .includes('cancel')
    );
  }
}
