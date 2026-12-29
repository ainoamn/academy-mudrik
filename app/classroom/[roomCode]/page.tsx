import { LiveClassroom } from '@/components/live-classroom';
export default async function ClassroomPage({params}:{params:Promise<{roomCode:string}>}){
  const {roomCode}=await params;
  return <main className="classroom-page"><LiveClassroom roomCode={roomCode}/></main>;
}
