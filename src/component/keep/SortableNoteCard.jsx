import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import KeepNoteCard from "./KeepNoteCard";

export default function SortableNoteCard({
  note,
  images,
  allLabels,
  onOpen,
  disabled = false,
  isAnyDragging = false,
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: note.clientId,
    disabled,
  });

  // Use CSS.Translate (NOT CSS.Transform) so cards of different heights NEVER stretch or squash!
  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    touchAction: disabled ? "auto" : "manipulation",
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={
        isDragging
          ? "rounded-2xl border-2 border-dashed border-neutral-300 dark:border-neutral-600 bg-black/[0.03] dark:bg-white/[0.03]"
          : ""
      }
    >
      <div className={isDragging ? "opacity-0 pointer-events-none" : "opacity-100"}>
        <KeepNoteCard
          note={note}
          images={images}
          allLabels={allLabels}
          onOpen={onOpen}
          disableLayoutAnimation={isAnyDragging || isDragging}
        />
      </div>
    </div>
  );
}
