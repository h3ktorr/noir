"use client";

import { createPostAction } from "@/actions/createPost";
import ImageComp from "@/components/ImageComp";
import { AppContext } from "@/context/AppContext";
import { X, Image as LumineImage, Smile, CalendarClock, MapPin } from "lucide-react";
import { useContext, useEffect, useRef, useState, useActionState } from "react";

const page = () => {
  const { isCreatePostOpen, closeCreatePost} = useContext(AppContext)!;
  const createPostRef = useRef<HTMLDivElement>(null);
  const [media, setMedia] = useState<File | null>(null);
  
  const [state, formAction, pending] = useActionState(
  createPostAction,
  { success: false, error: false }
);
  
  const handleCreatePostClose = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
   if (e.target === createPostRef.current) {
     closeCreatePost();
   }
  };

  const handleMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setMedia(e.target.files[0]);
    }
  };  

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!media) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(media);
    setPreviewUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [media]);

  useEffect(() => {
    if (isCreatePostOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isCreatePostOpen]);

  return (
    <div ref={createPostRef} 
      onClick={handleCreatePostClose} 
      className={
        isCreatePostOpen
          ? "fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 opacity-100 transition-all duration-500 ease-in sm:p-6"
          : "fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/50 p-3 opacity-0 -translate-x-full transition-all duration-500 ease-in"
      }>
      <div className="my-auto flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-y-auto rounded-2xl bg-foreground p-3 text-background sm:p-6 md:p-8">
        <div className="flex items-center justify-between border-b border-background/10 px-2 py-3 sm:px-3">
          <h3 className="text-xl font-bold">Create Post</h3>
          <X
            size={20}
            onClick={closeCreatePost}
            className="cursor-pointer rounded-full transition hover:bg-background/10"
          />
        </div>
        <form action={formAction} className="flex min-w-0 flex-col gap-4 p-2 sm:flex-row sm:gap-5 sm:p-3">
          <ImageComp src="assets/profile-3.jpg" alt="profile" w={48} h={48} className="w-12 h-12 rounded-full mb-4 hidden sm:block"/>
          <div className="flex min-w-0 w-full flex-col">
            <textarea rows={5} name="desc" className="w-full min-w-0 resize-none rounded-lg border border-background/30 bg-transparent p-3 text-background outline-none transition focus:border-primary" placeholder="What's on your mind?"></textarea>
            {
              media?.type.includes("image") && previewUrl && <div className="relative mt-4 h-40 w-full max-w-60 overflow-hidden rounded-lg">
                <ImageComp 
                  src={previewUrl}
                  alt=""
                  w={160}
                  h={160}
                  className="object-cover"
                />
                <X size={18} onClick={() => setMedia(null)} className="absolute top-1 right-1 cursor-pointer bg-black/50 rounded-full p-1 text-white"/>
              </div>
            }
            {
              media?.type.includes("video") && previewUrl && <div className="relative mt-4 w-full max-w-60 overflow-hidden rounded-lg">
                <video src={previewUrl} controls className="block h-auto max-h-60 w-full object-contain"/>
                <X size={18} onClick={() => setMedia(null)} className="absolute top-1 right-1 cursor-pointer bg-black/50 rounded-full p-1 text-white"/>
              </div>
            }
            <div className="mt-2 flex justify-between items-center">
              <div className="mt-4 flex gap-1 sm:gap-2">
                  <label htmlFor="media-input">
                    <LumineImage className="inline mr-4 cursor-pointer hover:text-primary transition w-5 sm:w-6"/>
                  </label>
                  <input id="media-input" type="file" name="file" accept="image/*,video/*" onChange={handleMediaChange} className="hidden"/>
                <Smile className="inline mr-4 cursor-pointer hover:text-primary transition w-5 sm:w-6"/>
                <CalendarClock className="inline mr-4 cursor-pointer hover:text-primary transition w-5 sm:w-6"/>
                <MapPin className="inline mr-4 cursor-pointer hover:text-primary transition w-5 sm:w-6"/>
              </div>
              <button type="submit" className="mt-4 ml-auto bg-background text-foreground px-3 sm:px-4 py-1 sm:py-2 rounded-lg hover:bg-primary/80 transition">Post</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

export default page
