import { AdmissionForm } from '@/components/admission-form';
export default async function AdmissionsPage({searchParams}:{searchParams:Promise<{level?:string;course?:string}>}) {
  const params = await searchParams;
  return <AdmissionForm initialLevel={params.level ?? ''} initialCourse={params.course ?? ''} />;
}
