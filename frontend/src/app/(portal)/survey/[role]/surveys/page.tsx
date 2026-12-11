import { SurveyRespondentPortal } from "@/components/survey/SurveyRespondentPortal";

interface SurveyRoleSurveysPageProps {
  params: Promise<{ role: string }>;
}

export default async function SurveyRoleSurveysPage({
  params,
}: SurveyRoleSurveysPageProps) {
  const { role } = await params;
  return <SurveyRespondentPortal roleSlug={role} />;
}
