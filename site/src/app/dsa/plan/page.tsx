import StudyPlan from '@/components/dsa/StudyPlan';
import PageContainer from '@/components/shared/PageContainer';
import site from '@/generated/dsa.json';

export const metadata = { title: 'Study plan' };

export default function StudyPlanPage() {
  return (
    <PageContainer width="wide">
      <StudyPlan weeks={site.plan} patterns={site.patterns} />
    </PageContainer>
  );
}
