// Three.js parçasını tek seferlik yükler; main.tsx erken başlatır, Sky aynı sözü bekler.
type SkyModule = typeof import('./sky-gl');
let promise: Promise<SkyModule> | null = null;

export const loadSky = (): Promise<SkyModule> =>
  (promise ??= import('./sky-gl').catch((e) => {
    promise = null; // başarısızsa sonraki denemeye izin ver
    throw e;
  }));
