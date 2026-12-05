import { useTranslation } from 'react-i18next';

/** The line under the problem: praise after a right answer (shape + word, not colour alone). */
export function Feedback({ praise }: { praise: number | null }) {
  const { t } = useTranslation('games');
  const key = (['praise1', 'praise2', 'praise3', 'praise4'] as const)[(praise ?? 0) % 4]!;
  return (
    <p className="feedback" role="status">
      {praise !== null && (
        <>
          <span aria-hidden="true">✓</span> {t(key)}
        </>
      )}
    </p>
  );
}
