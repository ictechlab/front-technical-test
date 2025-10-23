export class FileIconUtil {
  private static readonly ICON_MAP: { [key: string]: string } = {
    folder: 'bi-folder-fill text-warning',
    image: 'bi-file-image-fill text-primary',
    video: 'bi-file-play-fill text-danger',
    audio: 'bi-file-music-fill text-info',
    pdf: 'bi-file-pdf-fill text-danger',
    zip: 'bi-file-zip-fill text-secondary',
    text: 'bi-file-text-fill text-secondary',
    default: 'bi-file-earmark-fill text-secondary'
  };

  static getIconClass(item: { folder: boolean; mimeType?: string }): string {
    if (item.folder) {
      return this.ICON_MAP["folder"];
    }

    if (!item.mimeType) {
      return this.ICON_MAP["default"];
    }

    const mimeType = item.mimeType.toLowerCase();

    if (mimeType.startsWith('image/')) {
      return this.ICON_MAP["image"];
    }

    if (mimeType.startsWith('video/')) {
      return this.ICON_MAP["video"];
    }

    if (mimeType.startsWith('audio/')) {
      return this.ICON_MAP["audio"];
    }

    if (mimeType.includes('pdf')) {
      return this.ICON_MAP["pdf"];
    }

    if (mimeType.includes('zip') || mimeType.includes('compressed')) {
      return this.ICON_MAP["zip"];
    }

    if (mimeType.includes('text/')) {
      return this.ICON_MAP["text"];
    }

    return this.ICON_MAP["default"];
  }

}

