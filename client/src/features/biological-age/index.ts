/**
 * Biological Age Projection — feature public surface.
 * Import from here rather than reaching into internal files.
 */
export { BiologicalAgePage } from './pages/BiologicalAgePage';
export { AssessmentWizard } from './AssessmentWizard';
export { useProjectBiologicalAge } from './hooks/useProjectBiologicalAge';
export { useLiveProjection } from './hooks/useLiveProjection';
export { runLocalProjection } from './engine';
export type { BiologicalAgeInput, BiologicalAgeResult, ProjectionSource } from './types';
