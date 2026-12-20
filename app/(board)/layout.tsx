import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import BoardFooter from "@/components/BoardFooter";
import CreatePost from "@/components/CreatePost";

export default function BoardLayout({
  children,
  modal,
}: Readonly<{
  children: React.ReactNode;
  modal?: React.ReactNode;
}>) {
  return (
    <div className="min-h-dvh">
      <Sidebar />
      <Navbar />

      <main
        className="
          pt-14
          w-screen md:w-[calc(100vw-6rem)]
          min-h-dvh
          flex flex-col
          overflow-x-hidden
          pb-16
          md:h-dvh md:min-h-0
          md:ml-24 md:pb-11
        "
      >
        <div className="flex-1 flex flex-col min-h-0">
          {children}
        </div>

        <BoardFooter />
      </main>

      <CreatePost />
    </div>
  );
}
