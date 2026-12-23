import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/Input";
import { Spinner } from "../../components/ui/Spinner";
import { Table, TBody, Td, Th, THead, Tr } from "../../components/ui/Table";
import { ConfirmDialog } from "../../features/admin/ConfirmDialog";
import { Pager } from "../../features/admin/Pager";
import { useAdminGallery, useCreateGalleryPhoto, useDeleteGalleryPhoto } from "../../hooks/useAdmin";
import { errorMessage } from "../../lib/api";
import { toast } from "../../store/ui";

export function AdminGallery() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [newUrl, setNewUrl] = useState("");
  const [newAlt, setNewAlt] = useState("");
  const [newCaption, setNewCaption] = useState("");
  const [newFile, setNewFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  const photos = useAdminGallery({ page });
  const create = useCreateGalleryPhoto();
  const del = useDeleteGalleryPhoto();

  const rows = photos.data?.data ?? [];
  const meta = photos.data?.meta;

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setNewFile(file);
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const maxW = 800;
          const scale = Math.min(1, maxW / img.width);
          canvas.width = img.width * scale;
          canvas.height = img.height * scale;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const dataUrl = canvas.toDataURL(file.type || "image/jpeg", 0.8);
            setFilePreview(dataUrl);
          } else {
            setFilePreview(e.target?.result as string | null);
          }
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    } else {
      setFilePreview(null);
    }
  };

  const resetFileInput = () => {
    setNewFile(null);
    setFilePreview(null);
    setFileInputKey((k) => k + 1);
  };

  const effectiveUrl = newFile ? filePreview ?? newUrl : newUrl;

  async function onCreate() {
    const url = effectiveUrl?.trim();
    if (!url) return;
    try {
      await create.mutateAsync({
        url,
        caption: newCaption.trim() || null,
        alt: newAlt.trim() || null,
      });
      setNewUrl("");
      setNewAlt("");
      setNewCaption("");
      resetFileInput();
      setCreating(false);
      toast.success("Photo added to gallery.");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function onDelete(id: string) {
    setPendingDelete(id);
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    try {
      await del.mutateAsync(pendingDelete);
      setPendingDelete(null);
      toast.success("Photo removed.");
    } catch (err) {
      toast.error(errorMessage(err));
      setPendingDelete(null);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-navy-900">Gallery</h2>
        <p className="text-navy-900">
          Manage landing-page gallery photos. Add or remove images shown on the home page.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <Input
          label="Search URL or caption"
          placeholder="Filter photos"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <div className="flex items-end">
          <Button
            size="sm"
            variant={creating ? "secondary" : "primary"}
            onClick={() => setCreating(!creating)}
            disabled={photos.isLoading}
          >
            {creating ? "Cancel" : "Add photo"}
          </Button>
        </div>
      </div>

      {creating && (
        <div className="grid gap-3 sm:grid-cols-4">
          <Input
            label="Image URL (or upload a file below)"
            placeholder="https://images.unsplash.com/..."
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
          />
          <Input
            label="Alt text (optional)"
            placeholder="Description of the image"
            value={newAlt}
            onChange={(e) => setNewAlt(e.target.value)}
          />
          <Input
            label="Caption (optional)"
            placeholder="Photo caption"
            value={newCaption}
            onChange={(e) => setNewCaption(e.target.value)}
          />
          <label className="flex flex-col items-start gap-2">
            <span className="text-sm font-medium text-navy-900">Upload from device</span>
            <input
              key={String(fileInputKey)}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="block w-full text-sm text-navy-900 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-gold-500 file:text-navy-900 hover:file:bg-gold-400"
            />
            {newFile && (
              <div className="mt-2 flex items-center gap-3">
                {filePreview && (
                  <img src={filePreview} alt="Preview" className="w-16 h-16 rounded object-cover border border-gold-500/20" />
                )}
                <span className="text-sm text-navy-900/70 truncate max-w-xs" title={newFile.name}>
                  {newFile.name}
                </span>
                <button
                  type="button"
                  onClick={resetFileInput}
                  className="text-xs text-red-600 hover:text-red-500 underline"
                >
                  Remove file
                </button>
              </div>
            )}
          </label>
          <p className="text-xs text-navy-900/50 col-span-4">
            Uploaded images are stored as data URLs in the database. Use a URL for larger images.
          </p>
          <Button size="sm" variant="primary" onClick={onCreate} loading={create.isPending} disabled={!effectiveUrl?.trim()}>
            Add
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setCreating(false)}>
            Cancel
          </Button>
        </div>
      )}

      {photos.isLoading ? (
        <div className="flex justify-center py-12 text-navy-900">
          <Spinner />
        </div>
      ) : photos.isError ? (
        <EmptyState
          icon="⚠️"
          title="Could not load gallery"
          action={<Button onClick={() => photos.refetch()}>Try again</Button>}
        />
      ) : rows.length === 0 ? (
        <EmptyState icon="🖼️" title="No gallery photos" description="Add your first photo above." />
      ) : (
        <>
          <Table>
            <THead>
              <Tr>
                <Th>Preview</Th>
                <Th>URL</Th>
                <Th>Caption</Th>
                <Th>Added</Th>
                <Th className="text-right" />
              </Tr>
            </THead>
            <TBody>
              {rows.map((p) => (
                <Tr key={p.id}>
                  <Td className="w-24">
                    <img
                      src={p.url}
                      alt={p.alt ?? p.caption ?? ""}
                      className="h-16 w-full object-cover rounded-lg border border-gold-500/20"
                    />
                  </Td>
                  <Td>
                    <p className="text-xs text-navy-900 truncate max-w-xs" title={p.url}>
                      {p.url}
                    </p>
                  </Td>
                  <Td>
                    <p className="text-sm text-navy-900">{p.caption ?? "-"}</p>
                  </Td>
                  <Td className="text-xs text-navy-900 whitespace-nowrap">{new Date(p.createdAt).toLocaleDateString()}</Td>
                  <Td className="text-right">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => onDelete(p.id)}
                      className="text-red-600 hover:text-red-500"
                    >
                      Remove
                    </Button>
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
          {meta && <Pager page={meta.page} totalPages={meta.totalPages} total={meta.total} onChange={setPage} />}
        </>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        loading={del.isPending}
        danger
        title="Remove this photo?"
        confirmLabel="Remove"
      >
        <p>The photo will be removed from the landing-page gallery immediately.</p>
      </ConfirmDialog>
    </div>
  );
}
