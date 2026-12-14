import { TaskEditor, type TaskPageProps } from "@/components/task-editor";

export default function TaskPage(props: TaskPageProps) {
  return <TaskEditor {...props} />;
}
