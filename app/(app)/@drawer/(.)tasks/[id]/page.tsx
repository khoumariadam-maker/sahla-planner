import { TaskDrawer } from "@/components/task-drawer";
import { TaskEditor, type TaskPageProps } from "@/components/task-editor";

export default function OpenTask(props: TaskPageProps) {
  return <TaskDrawer><TaskEditor {...props} compact /></TaskDrawer>;
}
