import { auth } from "@/auth";
import { AiChatWorkspace } from "@/components/AiChatWorkspace";

export default async function AiPage() {
  const session = await auth();
  return (
    <AiChatWorkspace
      userName={session?.user?.name ?? null}
      userImage={session?.user?.image ?? null}
    />
  );
}