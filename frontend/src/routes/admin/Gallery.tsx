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
  const [newCaption, setNewCaption] = useState("");
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  const photos = useAdminGallery({ page });
  const create = useCreateGalleryPhoto();
  const del = useDeleteGalleryPhoto();

  const rows = photos.data?.data ?? [];
  const meta = photos.data?.meta;

  async function onCreate() {
    if (!newUrl.trim()) return;
    try {
      await create.mutateAsync({
        url: newUrl.trim(),
        caption: newCaption.trim() || null,
      });
      setNewUrl("");
      setNewCaption("");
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
            label="Image URL"
            placeholder="https://images.unsplash.com/..."
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
          />
          <Input
            label="Caption (optional)"
            placeholder="Photo caption"
            value={newCaption}
            onChange={(e) => setNewCaption(e.target.value)}
          />
          <Button size="sm" variant="primary" onClick={onCreate} loading={create.isPending} disabled={!newUrl.trim()}>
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
