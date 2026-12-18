import { resolvePublicUrl } from './publicUrl';

export class AssetResource {
  private constructor(private readonly _image: HTMLImageElement) {}

  get image(): CanvasImageSource {
    return this._image;
  }

  static load(key: string, src: string): Promise<AssetResource> {
    return new Promise((resolve, reject) => {
      const image = new Image();
      const clearHandlers = (): void => {
        image.onload = null;
        image.onerror = null;
      };
      image.onload = (): void => {
        clearHandlers();
        resolve(new AssetResource(image));
      };
      image.onerror = (): void => {
        clearHandlers();
        reject(new Error(`AssetLoader: failed to load asset "${key}" from "${src}"`));
      };
      image.src = resolvePublicUrl(src);
    });
  }
}
