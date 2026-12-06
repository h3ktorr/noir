import Feed from "@/components/Feed";
import Stories from "@/components/Stories";
import Weather from "@/components/dashboard/Weather";
import TopHeadlines from "@/components/dashboard/TopHeadlines";
import TechnologyNews from "@/components/dashboard/TechnologyNews";
import WorldBusiness from "@/components/dashboard/WorldBusiness";
import CryptoMarket from "@/components/dashboard/CryptoMarket";
import DeveloperSpotlight from "@/components/dashboard/DeveloperSpotlight";
import TodaysInspiration from "@/components/dashboard/TodaysInspiration";

export default function Home() {
  return (
    <div className="md:w-[calc(100vw-180px)]">
      <Stories />

      <div className="flex w-full grow">
        <Feed />

        <div className="flex-1 max-h-screen overflow-y-auto hidden lg:block">
          <div className="w-11/12 mx-auto py-4 space-y-4">
            <Weather />
            <TopHeadlines />
            <TechnologyNews />
            <WorldBusiness />
            <CryptoMarket />
            <DeveloperSpotlight />
            <TodaysInspiration />
          </div>
        </div>
      </div>
    </div>
  );
}
