import { useTranslation } from 'react-i18next';
import EmptyState from '../../../../../components/EmptyState/EmptyState';
import './FlashcardCompletionState.css';

export default function FlashcardCompletionState({ message }) {
  const { t } = useTranslation('learning');

  return (
    <EmptyState
      icon="task_alt"
      title={t('flashcard.completeTitle')}
      description={message}
      className="flashcard-completion-state"
    />
  );
}
