import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export interface ImageItem {
  id: string;
  file: File;
  previewUrl: string;
}

interface ReorderableImageListProps {
  items: ImageItem[];
  onChange: (items: ImageItem[]) => void;
  onRemove: (id: string) => void;
}

function SortableImage({ item, onRemove }: { item: ImageItem; onRemove: (id: string) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: item.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition
  };

  return (
    <div ref={setNodeRef} style={style} className="image-row">
      <button className="drag-handle" type="button" {...attributes} {...listeners}>
        拖动
      </button>
      <img src={item.previewUrl} alt={item.file.name} />
      <span>{item.file.name}</span>
      <button type="button" onClick={() => onRemove(item.id)}>
        删除
      </button>
    </div>
  );
}

export function ReorderableImageList({ items, onChange, onRemove }: ReorderableImageListProps) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((item) => item.id === active.id);
    const newIndex = items.findIndex((item) => item.id === over.id);
    onChange(arrayMove(items, oldIndex, newIndex));
  }

  if (items.length === 0) return null;

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
        <div className="image-list">
          {items.map((item) => (
            <SortableImage key={item.id} item={item} onRemove={onRemove} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
