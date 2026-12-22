import type { Asset, Face, FitMode, PdfSource, Rotation, Settings } from '../domain/types';
import { DEFAULT_SETTINGS, clampLeaves, slotCount } from '../domain/formats';
import { createEmptyFaces, resizeFaces } from '../domain/imposition';

export interface ProjectState {
  settings: Settings;
  faces: Face[];
  assets: Asset[];
  pdfSources: PdfSource[];
}

export type ProjectAction =
  | { type: 'patchSettings'; patch: Partial<Settings> }
  | { type: 'addAssets'; assets: Asset[]; pdfSources: PdfSource[] }
  | { type: 'swapFaces'; from: number; to: number }
  | { type: 'assignAsset'; faceIndex: number; assetId: string }
  | { type: 'clearFace'; faceIndex: number }
  | { type: 'rotateFace'; faceIndex: number; rotation: Rotation }
  | { type: 'cycleFit'; faceIndex: number }
  | { type: 'setFaceFit'; faceIndex: number; fit: FitMode }
  | { type: 'duplicateFace'; faceIndex: number; targetIndex: number }
  | { type: 'autoAssign' }
  | { type: 'fillEmptyFromUnused' }
  | { type: 'removeAsset'; assetId: string }
  | { type: 'clearAllAssets' }
  | { type: 'resetProject' };

export function createInitialProjectState(): ProjectState {
  const settings = { ...DEFAULT_SETTINGS };
  return {
    settings,
    faces: createEmptyFaces(slotCount(settings), settings.fitMode),
    assets: [],
    pdfSources: [],
  };
}

function nextRotationValue(rotation: Rotation): Rotation {
  return ((rotation + 90) % 360) as Rotation;
}

function unusedAssets(state: ProjectState): Asset[] {
  const used = new Set(state.faces.map((face) => face.assetId).filter(Boolean));
  return state.assets.filter((asset) => !used.has(asset.id));
}

function clearFaceContent(face: Face, fit: FitMode): Face {
  return { ...face, assetId: null, rotation: 0, fit };
}

export function projectReducer(state: ProjectState, action: ProjectAction): ProjectState {
  switch (action.type) {
    case 'patchSettings': {
      const fitChanged = action.patch.fitMode !== undefined && action.patch.fitMode !== state.settings.fitMode;
      const merged: Settings = { ...state.settings, ...action.patch };
      merged.leaves = clampLeaves(merged.leaves);
      merged.title = merged.title ?? state.settings.title;

      const count = slotCount(merged);
      let faces = resizeFaces(state.faces, count, merged.fitMode);
      if (fitChanged) {
        faces = faces.map((face) => ({ ...face, fit: merged.fitMode }));
      }
      return { ...state, settings: merged, faces };
    }

    case 'addAssets': {
      const newAssets = action.assets;
      if (newAssets.length === 0 && action.pdfSources.length === 0) return state;
      let queue = [...newAssets];
      const faces = state.faces.map((face) => {
        if (face.assetId || queue.length === 0) return face;
        const asset = queue.shift()!;
        return { ...face, assetId: asset.id, rotation: 0 as Rotation, fit: state.settings.fitMode };
      });
      queue = [];
      return {
        ...state,
        assets: [...state.assets, ...newAssets],
        pdfSources: [...state.pdfSources, ...action.pdfSources],
        faces,
      };
    }

    case 'swapFaces': {
      if (action.from === action.to) return state;
      const from = state.faces[action.from];
      const to = state.faces[action.to];
      if (!from || !to) return state;
      const faces = [...state.faces];
      faces[action.from] = { ...to, id: from.id };
      faces[action.to] = { ...from, id: to.id };
      return { ...state, faces };
    }

    case 'assignAsset': {
      if (!state.assets.some((asset) => asset.id === action.assetId)) return state;
      const current = state.faces[action.faceIndex];
      if (!current) return state;
      const faces = [...state.faces];
      faces[action.faceIndex] = {
        ...current,
        assetId: action.assetId,
        rotation: 0,
        fit: state.settings.fitMode,
      };
      return { ...state, faces };
    }

    case 'clearFace': {
      const current = state.faces[action.faceIndex];
      if (!current) return state;
      const faces = [...state.faces];
      faces[action.faceIndex] = clearFaceContent(current, state.settings.fitMode);
      return { ...state, faces };
    }

    case 'rotateFace': {
      const current = state.faces[action.faceIndex];
      if (!current) return state;
      const faces = [...state.faces];
      faces[action.faceIndex] = { ...current, rotation: action.rotation };
      return { ...state, faces };
    }

    case 'cycleFit': {
      const current = state.faces[action.faceIndex];
      if (!current) return state;
      const faces = [...state.faces];
      faces[action.faceIndex] = {
        ...current,
        fit: current.fit === 'fill' ? 'contain' : 'fill',
      };
      return { ...state, faces };
    }

    case 'setFaceFit': {
      const current = state.faces[action.faceIndex];
      if (!current) return state;
      const faces = [...state.faces];
      faces[action.faceIndex] = { ...current, fit: action.fit };
      return { ...state, faces };
    }

    case 'duplicateFace': {
      const source = state.faces[action.faceIndex];
      const target = state.faces[action.targetIndex];
      if (!source?.assetId || !target || target.assetId || action.faceIndex === action.targetIndex) return state;
      const faces = [...state.faces];
      faces[action.targetIndex] = {
        ...target,
        assetId: source.assetId,
        rotation: source.rotation,
        fit: source.fit,
      };
      return { ...state, faces };
    }

    case 'autoAssign': {
      const faces = state.faces.map((face, index) => {
        const asset = state.assets[index];
        if (!asset) return clearFaceContent(face, state.settings.fitMode);
        return { ...face, assetId: asset.id, rotation: 0 as Rotation, fit: state.settings.fitMode };
      });
      return { ...state, faces };
    }

    case 'fillEmptyFromUnused': {
      const queue = state.assets.filter((asset) => !state.faces.some((face) => face.assetId === asset.id));
      if (queue.length === 0) return state;
      let next = 0;
      const faces = state.faces.map((face) => {
        if (face.assetId || next >= queue.length) return face;
        const asset = queue[next]!;
        next += 1;
        return { ...face, assetId: asset.id, rotation: 0 as Rotation, fit: state.settings.fitMode };
      });
      return { ...state, faces };
    }

    case 'removeAsset': {
      const faces = state.faces.map((face) =>
        face.assetId === action.assetId ? clearFaceContent(face, state.settings.fitMode) : face,
      );
      return {
        ...state,
        faces,
        assets: state.assets.filter((asset) => asset.id !== action.assetId),
      };
    }

    case 'clearAllAssets': {
      return {
        ...state,
        assets: [],
        pdfSources: [],
        faces: state.faces.map((face) => clearFaceContent(face, state.settings.fitMode)),
      };
    }

    case 'resetProject': {
      return createInitialProjectState();
    }

    default:
      return state;
  }
}

export function firstEmptyFaceIndex(faces: readonly Face[], skipIndex = -1): number {
  return faces.findIndex((face, index) => !face.assetId && index !== skipIndex);
}

export function countUnused(state: ProjectState): number {
  return unusedAssets(state).length;
}

export { nextRotationValue };

