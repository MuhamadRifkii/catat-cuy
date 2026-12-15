import { Trash2, CloudUpload } from "lucide-react";
import { useImageUrl } from "../../hooks/useImageUrl";

function SingleNoteImage({
  image,
  editable,
  onDelete,
  onOpen,
  className = "",
}) {
  const src = useImageUrl(image);
  if (!src) return null;

  return (
    <div className={`relative group/img overflow-hidden bg-black/5 dark:bg-white/5 ${className}`}>
      <img
        src={src}
        alt="Lampiran catatan"
        loading="lazy"
        onClick={(e) => {
          if (onOpen) {
            e.stopPropagation();
            onOpen();
          }
        }}
        className="w-full h-full object-cover transition-transform duration-200 group-hover/img:scale-[1.02] cursor-zoom-in"
      />

      {image.syncStatus === "pending" && (
        <span
          title="Menunggu unggah ke cloud"
          className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-black/60 text-white text-[10px] flex items-center gap-1 backdrop-blur-sm"
        >
          <CloudUpload className="w-3 h-3" />
          Lokal
        </span>
      )}

      {editable && onDelete && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(image);
          }}
          title="Hapus gambar"
          className="absolute bottom-2 right-2 w-8 h-8 rounded-lg bg-black/65 hover:bg-red-600 text-white flex items-center justify-center opacity-0 group-hover/img:opacity-100 focus:opacity-100 transition-opacity"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

export default function NoteImageGrid({
  images = [],
  editable = false,
  onDeleteImage,
  onOpenLightbox,
  compact = false,
}) {
  if (!images || images.length === 0) return null;

  if (images.length === 1) {
    return (
      <div className="w-full overflow-hidden">
        <SingleNoteImage
          image={images[0]}
          editable={editable}
          onDelete={onDeleteImage}
          onOpen={onOpenLightbox ? () => onOpenLightbox(images, 0) : undefined}
          className={compact ? "max-h-56 w-full" : "max-h-96 w-full"}
        />
      </div>
    );
  }

  const gridCols = images.length === 2 ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3";
  const tileHeight = compact ? "h-32" : "h-44";

  return (
    <div className={`grid ${gridCols} gap-0.5 w-full overflow-hidden`}>
      {images.map((img, idx) => (
        <SingleNoteImage
          key={img.clientId || idx}
          image={img}
          editable={editable}
          onDelete={onDeleteImage}
          onOpen={onOpenLightbox ? () => onOpenLightbox(images, idx) : undefined}
          className={`${tileHeight} ${
            images.length === 3 && idx === 0 ? "col-span-2 sm:col-span-1" : ""
          }`}
        />
      ))}
    </div>
  );
}
