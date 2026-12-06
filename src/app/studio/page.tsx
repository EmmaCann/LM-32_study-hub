import { getCurriculum } from '@/lib/study-content';
import { StudyPortal } from '@/components/study-portal';

export const metadata = { title: 'Il mio studio' };

export default function StudyPage() {
  return <StudyPortal lessons={getCurriculum()} />;
}
