import { AuthPanel } from "@/components/auth-panel";
import { HaolemeApp } from "@/components/haoleme-app";
import { getSessionToken } from "@/app/actions";
import { getSelectedDate, getTodayString } from "@/lib/dates";
import { getCurrentUser, getHomeData } from "@/lib/service";

export const dynamic = "force-dynamic";

type HomeProps = {
  searchParams?: Promise<{ date?: string | string[] }>;
};

export default async function Home({ searchParams }: HomeProps) {
  const today = getTodayString();
  const params = await searchParams;
  const queryDate = Array.isArray(params?.date) ? params?.date[0] : params?.date;
  const selectedDate = getSelectedDate(queryDate, today);
  const user = await getCurrentUser(await getSessionToken());

  if (!user) {
    return <AuthPanel />;
  }

  const data = await getHomeData(user.id, selectedDate);

  return <HaolemeApp today={today} selectedDate={selectedDate} user={user} {...data} />;
}
