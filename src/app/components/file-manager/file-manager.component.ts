import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { FileService } from '../../services/file.service';
import { FileItem } from '../../models/file-item.model';
import { FileIconUtil } from '../../utils/file-icon.util';

@Component({
  selector: 'app-file-manager',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './file-manager.component.html',
  styleUrl: './file-manager.component.scss'
})
export class FileManagerComponent implements OnInit {
  private readonly fileService = inject(FileService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  items = signal<FileItem[]>([]);
  currentFolderId = signal<string | null>(null);
  breadcrumbs = signal<FileItem[]>([]);
  loading = signal<boolean>(false);
  error = signal<string | null>(null);
  uploadProgress = signal<boolean>(false);

  newFolderName = signal<string>('');
  showNewFolderInput = signal<boolean>(false);

  renamingItem = signal<FileItem | null>(null);
  renameValue = signal<string>('');

  movingItem = signal<FileItem | null>(null);
  availableFolders = signal<FileItem[]>([]);

  isDraggingOver = signal<boolean>(false);

  currentFolderName = signal<string>('');

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const folderId = params.get('id');
      this.currentFolderId.set(folderId);
      this.loadItems();
      if (folderId) {
        this.loadBreadcrumbs(folderId);
      } else {
        this.breadcrumbs.set([]);
        this.currentFolderName.set('');
      }
    });
  }

  loadItems(): void {
    this.loading.set(true);
    this.error.set(null);
    debugger;
    this.fileService.getItems(this.currentFolderId()).subscribe({
      next: (response) => {
        this.items.set(response.items);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.message);
        this.loading.set(false);
      }
    });
  }

  private loadBreadcrumbs(folderId: string): void {
    this.fileService.getItemPath(folderId).subscribe({
      next: (response) => {
        // Remove root from breadcrumbs (first item)
        this.breadcrumbs.set(response.items);
      },
      error: (err) => {
        console.error('Error loading breadcrumbs:', err);
      }
    });
  }

  private fetchCurrentFolderInfo(folderId: string): void {
    const currentFolder = this.items().find(item => item.id === folderId);
    if (currentFolder) {
      this.currentFolderName.set(currentFolder.name);
    }
  }

  navigateToFolder(folder: FileItem): void {
    if (!folder.folder) return;
    this.router.navigate(['/folder', folder.id]);
  }

  navigateToRoot(): void {
    this.router.navigate(['/']);
  }

  navigateToBreadcrumb(folder: FileItem): void {
    this.router.navigate(['/folder', folder.id]);
  }

  onFileSelect(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    this.uploadFiles(input.files);
    input.value = '';
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver.set(false);

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.uploadFiles(files);
    }
  }

  private uploadFiles(files: FileList): void {
    this.uploadProgress.set(true);
    this.error.set(null);

    this.fileService.uploadFiles(files, this.currentFolderId()).subscribe({
      next: () => {
        this.uploadProgress.set(false);
        this.loadItems();
      },
      error: (err) => {
        this.error.set(err.message);
        this.uploadProgress.set(false);
      }
    });
  }

  downloadFile(item: FileItem, event?: Event): void {
    if (event) event.stopPropagation();
    if (item.folder) return;

    this.fileService.downloadFile(item.id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = item.name;
        link.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => {
        this.error.set(err.message);
      }
    });
  }

  deleteItem(item: FileItem, event: Event): void {
    if (item.folder) {
      event.stopPropagation();
    }

    const confirmMessage = item.folder
      ? `Are you sure you want to delete the folder "${item.name}" and all its contents?`
      : `Are you sure you want to delete "${item.name}"?`;

    if (!confirm(confirmMessage)) return;

    this.fileService.deleteItem(item.id).subscribe({
      next: () => {
        this.loadItems();
      },
      error: (err) => {
        this.error.set(err.message);
      }
    });
  }

  toggleNewFolderInput(): void {
    this.showNewFolderInput.set(!this.showNewFolderInput());
    this.newFolderName.set('');
  }

  createFolder(): void {
    const name = this.newFolderName().trim();
    if (!name) return;

    this.fileService.createFolder(name, this.currentFolderId()).subscribe({
      next: () => {
        this.newFolderName.set('');
        this.showNewFolderInput.set(false);
        this.loadItems();
      },
      error: (err) => {
        this.error.set(err.message);
      }
    });
  }

  cancelNewFolder(): void {
    this.showNewFolderInput.set(false);
    this.newFolderName.set('');
  }

  startRename(item: FileItem, event: Event): void {
    if (item.folder) {
      event.stopPropagation();
    }
    this.renamingItem.set(item);
    this.renameValue.set(item.name);
  }

  performRename(): void {
    const item = this.renamingItem();
    const newName = this.renameValue().trim();

    if (!item || !newName || newName === item.name) {
      this.cancelRename();
      return;
    }

    this.fileService.updateItem(item.id, newName).subscribe({
      next: () => {
        this.cancelRename();
        this.loadItems();
      },
      error: (err) => {
        this.error.set(err.message);
        this.cancelRename();
      }
    });
  }

  cancelRename(): void {
    this.renamingItem.set(null);
    this.renameValue.set('');
  }

  startMove(item: FileItem, event: Event): void {
    if (item.folder) {
      event.stopPropagation();
    }
    this.movingItem.set(item);
    this.loadAvailableFolders();
  }

  private loadAvailableFolders(): void {
    this.fileService.getItems(null).subscribe({
      next: (response) => {
        const folders = response.items.filter(i => i.folder);
        this.availableFolders.set(folders);
      },
      error: (err) => {
        console.error('Error loading folders:', err);
      }
    });
  }

  performMove(targetFolderId: string | null): void {
    const item = this.movingItem();
    if (!item) return;

    this.fileService.updateItem(item.id, undefined, targetFolderId || undefined).subscribe({
      next: () => {
        this.cancelMove();
        this.loadItems();
      },
      error: (err) => {
        this.error.set(err.message);
        this.cancelMove();
      }
    });
  }

  cancelMove(): void {
    this.movingItem.set(null);
    this.availableFolders.set([]);
  }

  formatFileSize(bytes?: number): string {
    if (!bytes) return '-';

    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }

    return `${size.toFixed(2)} ${units[unitIndex]}`;
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleString();
  }

  getItemIcon(item: FileItem): string {
    return FileIconUtil.getIconClass(item);
  }
}
