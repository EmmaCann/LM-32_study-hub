import { CourseOverview } from '@/components/study-portal';
import { getCurriculum } from '@/lib/study-content';
import { studyTrackId } from '@/lib/study-schema';

export const metadata = { title: 'Real-time' };

export default function RealtimePage() {
  return (
    <CourseOverview
      trackId="realtime"
      lessons={getCurriculum().filter((lesson) => studyTrackId(lesson) === 'realtime')}
    />
  );
}
