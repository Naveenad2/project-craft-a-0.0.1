import type { StageScene } from "./core/engine";
import type { MapController, MapMarks, MapOptions } from "./map/scene";
import type { CloserController, CloserOptions, GalleryController, GalleryOptions } from "./photo/lens";
import type { PhotoController, PhotoOptions } from "./photo/scene";
import type { SkinBlockController, SkinBlockOptions } from "./skinblock/scene";
import type { ProjectedZone, SkinMapController, SkinMapOptions } from "./skinmap/scene";

/** Everything drawn in a worker, by name. It crosses from the page, so options and events are plain data. */
export interface Scenes {
  photo: { options: PhotoOptions; controller: PhotoController; event: never };
  closer: { options: CloserOptions; controller: CloserController; event: never };
  gallery: { options: GalleryOptions; controller: GalleryController; event: never };
  skinblock: { options: SkinBlockOptions; controller: SkinBlockController; event: never };
  map: { options: MapOptions; controller: MapController; event: MapMarks };
  skinmap: { options: SkinMapOptions; controller: SkinMapController; event: readonly ProjectedZone[] };
}

export type SceneName = keyof Scenes;

/** Photographs have a worker of their own, so building a 3D scene never makes one stand still. */
export const isPhoto = (name: SceneName) => name === "photo" || name === "closer" || name === "gallery";

export type Surface = HTMLCanvasElement | OffscreenCanvas;

type Factory<K extends SceneName> = (canvas: Surface, signal: AbortSignal, options: Scenes[K]["options"], emit: (event: Scenes[K]["event"]) => void) => Promise<StageScene>;

export const factories: { [K in SceneName]: Factory<K> } = {
  photo: async (canvas, signal, options) => (await import("./photo/scene")).createPhoto(canvas, signal, options),
  closer: async (canvas, signal, options) => (await import("./photo/lens")).createCloser(canvas, signal, options),
  gallery: async (canvas, signal, options) => (await import("./photo/lens")).createGallery(canvas, signal, options),
  skinblock: async (canvas, signal, options) => (await import("./skinblock/scene")).createSkinBlock(canvas, signal, options),
  map: async (canvas, signal, options, emit) => (await import("./map/scene")).createMap(canvas, signal, options, emit),
  skinmap: async (canvas, signal, options, emit) => (await import("./skinmap/scene")).createSkinMap(canvas, signal, options, emit),
};
