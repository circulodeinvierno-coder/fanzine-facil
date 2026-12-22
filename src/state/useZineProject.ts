import { useCallback, useMemo, useReducer } from 'react';
import type { Asset, FitMode, PdfSource, Rotation, Settings } from '../domain/types';
import { countUnused, createInitialProjectState, firstEmptyFaceIndex, projectReducer } from './projectReducer';
import { revokeAsset } from '../engine/assetLoader';

export function useZineProject() {
  const [state, dispatch] = useReducer(projectReducer, undefined, createInitialProjectState);

  const patchSettings = useCallback((patch: Partial<Settings>) => {
    dispatch({ type: 'patchSettings', patch });
  }, []);

  const addAssets = useCallback((newAssets: Asset[], newPdfSources: PdfSource[]) => {
    dispatch({ type: 'addAssets', assets: newAssets, pdfSources: newPdfSources });
  }, []);

  const swapFaces = useCallback((from: number, to: number) => {
    dispatch({ type: 'swapFaces', from, to });
  }, []);

  const assignAsset = useCallback((faceIndex: number, assetId: string) => {
    dispatch({ type: 'assignAsset', faceIndex, assetId });
  }, []);

  const clearFace = useCallback((faceIndex: number) => {
    dispatch({ type: 'clearFace', faceIndex });
  }, []);

  const rotateFace = useCallback((faceIndex: number, rotation: Rotation) => {
    dispatch({ type: 'rotateFace', faceIndex, rotation });
  }, []);

  const cycleFit = useCallback((faceIndex: number) => {
    dispatch({ type: 'cycleFit', faceIndex });
  }, []);

  const setFaceFit = useCallback((faceIndex: number, fit: FitMode) => {
    dispatch({ type: 'setFaceFit', faceIndex, fit });
  }, []);

  /** Devuelve el índice donde se duplicó o -1 si no había hueco. */
  const duplicateFace = useCallback(
    (faceIndex: number): number => {
      const targetIndex = firstEmptyFaceIndex(state.faces, faceIndex);
      if (!state.faces[faceIndex]?.assetId || targetIndex < 0) return -1;
      dispatch({ type: 'duplicateFace', faceIndex, targetIndex });
      return targetIndex;
    },
    [state.faces],
  );

  const autoAssign = useCallback(() => dispatch({ type: 'autoAssign' }), []);
  const fillEmptyFromUnused = useCallback(() => dispatch({ type: 'fillEmptyFromUnused' }), []);

  const removeAsset = useCallback(
    (assetId: string) => {
      const asset = state.assets.find((item) => item.id === assetId);
      if (asset) revokeAsset(asset);
      dispatch({ type: 'removeAsset', assetId });
    },
    [state.assets],
  );

  const clearAllAssets = useCallback(() => {
    for (const asset of state.assets) revokeAsset(asset);
    dispatch({ type: 'clearAllAssets' });
  }, [state.assets]);

  const resetProject = useCallback(() => {
    for (const asset of state.assets) revokeAsset(asset);
    dispatch({ type: 'resetProject' });
  }, [state.assets]);

  const unusedCount = useMemo(() => countUnused(state), [state]);

  return {
    ...state,
    unusedCount,
    patchSettings,
    addAssets,
    swapFaces,
    assignAsset,
    clearFace,
    rotateFace,
    cycleFit,
    setFaceFit,
    duplicateFace,
    autoAssign,
    fillEmptyFromUnused,
    removeAsset,
    clearAllAssets,
    resetProject,
  };
}

export type ZineProjectApi = ReturnType<typeof useZineProject>;
