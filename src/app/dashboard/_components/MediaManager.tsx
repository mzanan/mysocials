"use client";

import { useRef } from "react";
import Image from "next/image";
import {
  ChevronUp,
  ChevronDown,
  Trash2,
  Upload,
  Instagram,
  RotateCcw,
  RotateCwSquare,
  X,
  GripVertical,
  AlertTriangle,
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  arrayMove,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Text } from "@/components/ui/text";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { useDragSensors } from "@/hooks/useDragSensors";
import { MAX_IMAGES_PER_USER, MAX_VIDEOS_PER_USER } from "@/lib/media/limits";
import type { DashMedia, DashTab } from "@/types/dashboard";
import { useDashboardStore } from "./DashboardStore";
import { useImageUploader } from "./useImageUploader";
import { useInstagramImport } from "./useInstagramImport";
import { InstagramConnectButton } from "./InstagramConnectButton";
import { InstagramDisconnectButton } from "./InstagramDisconnectButton";
import { AddMediaOptions } from "./AddMediaOptions";
import { useMediaManager } from "./useMediaManager";

function SortableMedia({
  m,
  index,
  sortable,
  onReorder,
  onRemove,
  onRotate,
}: {
  m: DashMedia;
  index: number;
  sortable: boolean;
  onReorder: (index: number, dir: -1 | 1) => void;
  onRemove: (id: string) => void;
  onRotate: (id: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: m.id,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "group border-hairline bg-surface-subtle relative aspect-square overflow-hidden rounded-lg border",
        sortable && "cursor-grab active:cursor-grabbing",
        isDragging && "ring-accent z-20 opacity-80 ring-2"
      )}
      {...(sortable ? attributes : {})}
      {...(sortable ? listeners : {})}
    >
      {m.kind === "video" && !m.posterUrl ? (
        <video
          src={m.url}
          muted
          playsInline
          preload="metadata"
          className="pointer-events-none h-full w-full object-cover"
        />
      ) : (
        <Image
          src={m.posterUrl ?? m.url}
          alt=""
          fill
          className="pointer-events-none object-cover"
          sizes="120px"
          priority={index === 0}
        />
      )}
      {sortable && (
        <span className="pointer-events-none absolute top-1 left-1 grid h-7 w-7 place-items-center rounded-md bg-black/45 text-white opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
          <GripVertical size={14} />
        </span>
      )}
      {m.kind === "video" ? (
        <span className="pointer-events-none absolute top-1 right-1 rounded bg-black/60 px-1 text-[10px] text-white">
          ▶
        </span>
      ) : (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onRotate(m.id)}
          aria-label="Rotate"
          className="absolute top-1 right-1 grid h-7 w-7 place-items-center rounded-md bg-black/45 text-white opacity-100 transition hover:bg-black/65 sm:opacity-0 sm:group-hover:opacity-100"
        >
          <RotateCwSquare size={14} />
        </button>
      )}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-black/45 p-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100"
      >
        {sortable ? (
          <Button
            variant="overlay"
            size="iconSm"
            onClick={() => onReorder(index, -1)}
            aria-label="Move left"
          >
            <ChevronUp size={14} className="-rotate-90" />
          </Button>
        ) : (
          <span className="size-7" />
        )}
        <Button
          variant="danger"
          size="iconSm"
          onClick={() => onRemove(m.id)}
          aria-label="Delete"
        >
          <Trash2 size={14} />
        </Button>
        {sortable ? (
          <Button
            variant="overlay"
            size="iconSm"
            onClick={() => onReorder(index, 1)}
            aria-label="Move right"
          >
            <ChevronDown size={14} className="-rotate-90" />
          </Button>
        ) : (
          <span className="size-7" />
        )}
      </div>
    </div>
  );
}

type ThumbStatus =
  | "queued"
  | "pending"
  | "compressing"
  | "uploading"
  | "done"
  | "error";

function UploadThumb({
  previewUrl,
  status,
  progress,
  video,
}: {
  previewUrl: string;
  status: ThumbStatus;
  progress?: number;
  video?: boolean;
}) {
  const queued = status === "queued" || status === "pending";
  const pct =
    status === "compressing" && typeof progress === "number"
      ? Math.round(progress * 100)
      : null;
  return (
    <div className="border-hairline bg-surface-subtle relative aspect-square overflow-hidden rounded-lg border">
      {video ? (
        <video
          src={previewUrl}
          muted
          playsInline
          preload="metadata"
          className="h-full w-full object-cover"
        />
      ) : (
        <Image
          src={previewUrl}
          alt=""
          fill
          unoptimized
          className="object-cover"
          sizes="120px"
        />
      )}
      {status === "error" ? (
        <div className="bg-danger/55 absolute inset-0 grid place-items-center text-white">
          <AlertTriangle size={18} />
        </div>
      ) : queued ? (
        <div className="absolute inset-0 grid place-items-center bg-black/40 text-[10px] font-medium tracking-wide text-white/90">
          Queued
        </div>
      ) : (
        <div className="absolute inset-0 grid place-items-center bg-black/45">
          <Spinner className="size-5 text-white" />
          {pct !== null && (
            <span className="absolute bottom-1.5 text-[10px] font-medium text-white">
              {pct}%
            </span>
          )}
        </div>
      )}
      {pct !== null && (
        <div className="absolute inset-x-0 bottom-0 h-1 bg-white/25">
          <div className="h-full bg-white" style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}

export function MediaManager({
  tab,
  instagramEnabled,
  igUsesUsername,
  igConnected,
  igUsername,
  canImport,
}: {
  tab: DashTab;
  instagramEnabled: boolean;
  igUsesUsername: boolean;
  igConnected: boolean;
  igUsername: string | null;
  canImport: boolean;
}) {
  const {
    busy,
    videoItems,
    vidRef,
    onVideo,
    reorder,
    setOrder,
    removeMedia,
    rotateMedia,
    clearAll,
  } = useMediaManager(tab);
  const up = useImageUploader(tab);
  const { tabs } = useDashboardStore();
  const imgRef = useRef<HTMLInputElement>(null);
  const { importing, progress, start: onImport, afterConnect } = useInstagramImport(tab.id);
  const sensors = useDragSensors();

  const visibleMedia = tab.media.filter((m) =>
    tab.type === "video" ? m.kind === "video" : m.kind === "image",
  );
  const hiddenCount = tab.media.length - visibleMedia.length;
  const sortable = visibleMedia.length > 1;
  const pendingImages = up.items.filter((it) => it.status !== "done");
  const pendingVideos = videoItems.filter((it) => it.status !== "done");
  const hasPending = pendingImages.length > 0 || pendingVideos.length > 0;
  const cap = tab.type === "video" ? MAX_VIDEOS_PER_USER : MAX_IMAGES_PER_USER;
  const usedCount = tabs.reduce(
    (n, t) =>
      n +
      t.media.filter((m) =>
        tab.type === "video" ? m.kind === "video" : m.kind === "image",
      ).length,
    0,
  );
  const atCap = usedCount >= cap;

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = visibleMedia.findIndex((m) => m.id === active.id);
    const newIndex = visibleMedia.findIndex((m) => m.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const hidden = tab.media.filter((m) => !visibleMedia.includes(m));
    setOrder([...arrayMove(visibleMedia, oldIndex, newIndex), ...hidden]);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <div className="flex items-baseline gap-2">
          <Text variant="label">
            {tab.type === "video" ? "Videos" : "Photos"}
          </Text>
          <Text
            variant="caption"
            className={cn("tabular-nums", usedCount >= cap && "text-danger")}
          >
            {usedCount}/{cap}
          </Text>
        </div>
        <Text variant="caption">
          {tab.type === "video"
            ? "Upload videos to feature in this tab."
            : !instagramEnabled
              ? "Upload photos to show in this tab."
              : igUsesUsername
                ? "Add your own, or import from any public Instagram profile."
                : "Add your own, or import from a connected Instagram account."}
        </Text>
      </div>

      <input
        ref={imgRef}
        type="file"
        accept="image/*,.heic,.heif"
        multiple
        hidden
        onChange={(e) => {
          up.enqueue(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />

      {tab.type === "video" ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <input
            ref={vidRef}
            type="file"
            accept="video/*"
            multiple
            hidden
            onChange={onVideo}
          />
          <Button
            variant="secondary"
            disabled={atCap}
            onClick={() => vidRef.current?.click()}
            className="w-full sm:w-auto"
          >
            <Upload size={14} /> {busy ? "Add more" : "Add video"}
          </Button>
        </div>
      ) : instagramEnabled && !canImport ? (
        <AddMediaOptions
          onPickPhotos={() => imgRef.current?.click()}
          uploading={up.active}
          disabled={atCap}
        />
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button
            variant="secondary"
            disabled={up.active || atCap}
            onClick={() => imgRef.current?.click()}
            className="w-full sm:w-auto"
          >
            <Upload size={14} /> {up.active ? "Uploading…" : "Add photos"}
          </Button>
          {instagramEnabled &&
            (importing ? (
              <Button variant="secondary" disabled className="w-full sm:w-auto">
                <Instagram size={14} />{" "}
                {progress && progress.total > 0
                  ? `Importing ${progress.imported}/${progress.total}…`
                  : "Fetching from Instagram…"}
              </Button>
            ) : igConnected ? (
              <>
                <Button
                  variant="secondary"
                  disabled={atCap}
                  onClick={onImport}
                  className="w-full sm:w-auto"
                >
                  <Instagram size={14} /> Import from Instagram
                </Button>
                <InstagramDisconnectButton username={igUsername} />
              </>
            ) : (
              <InstagramConnectButton
                igUsesUsername={igUsesUsername}
                onConnected={() => afterConnect(atCap)}
              />
            ))}
        </div>
      )}

      {visibleMedia.length > 0 && (
        <ConfirmDialog
          title={
            tab.type === "video"
              ? "Delete all videos in this tab?"
              : "Delete all photos in this tab?"
          }
          description={`${visibleMedia.length} ${
            tab.type === "video" ? "video" : "photo"
          }${visibleMedia.length === 1 ? "" : "s"} will be deleted. The tab and its links stay. This can't be undone.`}
          confirmLabel={tab.type === "video" ? "Delete all videos" : "Delete all photos"}
          onConfirm={clearAll}
          trigger={(open) => (
            <Button
              variant="danger"
              size="sm"
              onClick={open}
              disabled={hasPending}
              className="self-start"
            >
              <Trash2 size={14} />
              {tab.type === "video" ? "Delete all videos" : "Delete all photos"}
            </Button>
          )}
        />
      )}

      {(visibleMedia.length > 0 || hasPending) && (
        <DndContext
          id={`media-${tab.id}`}
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
        >
          <SortableContext
            items={visibleMedia.map((m) => m.id)}
            strategy={rectSortingStrategy}
          >
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
              {visibleMedia.map((m, i) => (
                <SortableMedia
                  key={m.id}
                  m={m}
                  index={i}
                  sortable={sortable}
                  onReorder={reorder}
                  onRemove={removeMedia}
                  onRotate={rotateMedia}
                />
              ))}
              {pendingImages.map((it, i) => (
                <UploadThumb
                  key={`img-${i}`}
                  previewUrl={it.previewUrl}
                  status={it.status}
                />
              ))}
              {pendingVideos.map((it) => (
                <UploadThumb
                  key={`vid-${it.id}`}
                  previewUrl={it.previewUrl}
                  status={it.status}
                  progress={it.progress}
                  video
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {hiddenCount > 0 && (
        <Text variant="caption">
          {hiddenCount} {tab.type === "video" ? "photo" : "video"}
          {hiddenCount > 1 ? "s" : ""} hidden in this layout. Switch back to{" "}
          {tab.type === "video" ? "Photo grid" : "Video"} to see{" "}
          {hiddenCount > 1 ? "them" : "it"}.
        </Text>
      )}

      {!up.active && up.failed.length > 0 && (
        <div className="text-fg-subtle flex items-center gap-2 text-xs">
          <span>{up.failed.length} failed</span>
          <Button
            variant="secondary"
            className="h-7 px-2 text-xs"
            onClick={up.retry}
          >
            <RotateCcw size={12} /> Retry
          </Button>
          <Button
            variant="ghost"
            size="iconSm"
            onClick={up.clear}
            aria-label="Dismiss"
          >
            <X size={13} />
          </Button>
        </div>
      )}
    </div>
  );
}
