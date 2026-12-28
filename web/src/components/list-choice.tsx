import { t } from '../../../lib/i18n.js';
import { LISTS } from '../../../lib/vocab.js';
import { Segmented } from './ui/segmented';
import { LIST_INFO } from '@/data/lists';
import type { ListId } from '@/data/types';

/** Which word list the screen is about. */
export function ListChoice({ value, onChange }: { value: ListId; onChange: (list: ListId) => void }) {
  return <Segmented label={t('Liste de mots')} options={(LISTS as ListId[]).map((id) => ({ value: id, label: t(LIST_INFO[id].label) }))} value={value} onChange={onChange} />;
}
