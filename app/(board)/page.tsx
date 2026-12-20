import Feed from "@/components/Feed";
import Stories from "@/components/Stories";
import HomeContent from "@/components/HomeContent";

import Weather from "@/components/dashboard/Weather";
import TopHeadlines from "@/components/dashboard/TopHeadlines";
import TechnologyNews from "@/components/dashboard/TechnologyNews";
import WorldBusiness from "@/components/dashboard/WorldBusiness";
import CryptoMarket from "@/components/dashboard/CryptoMarket";
import DeveloperSpotlight from "@/components/dashboard/DeveloperSpotlight";
import TodaysInspiration from "@/components/dashboard/TodaysInspiration";

export default function Home() {
  return (
    <HomeContent
      stories={<Stories />}
      feed={<Feed />}
      dashboard={
        <>
          <Weather />
          <TopHeadlines />
          <TechnologyNews />
          <WorldBusiness />
          <CryptoMarket />
          {/* <DeveloperSpotlight /> */}
          <TodaysInspiration />
        </>
      }
    />
  );
}
