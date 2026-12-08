
const Footer = () => {
  return (
    <footer
      className="
        w-full shrink-0
        min-h-11
        flex items-center justify-center
        px-3 sm:px-4 py-3
        border-t border-gray-700
        dark:text-gray-400
        text-foreground/70
        bg-background

        md:fixed md:bottom-0 md:left-24
        md:w-[calc(100vw-6rem)]
        md:z-40
      "
    >
      <ul
        className="
          w-full flex flex-wrap
          justify-center items-center
          gap-x-4 sm:gap-x-8 md:gap-x-12
          gap-y-2
          text-[11px] sm:text-xs md:text-sm
        "
      >
        <li className="cursor-pointer whitespace-nowrap">Noir</li>
        <li className="cursor-pointer whitespace-nowrap">About</li>
        <li className="cursor-pointer whitespace-nowrap">Contact us</li>
        <li className="cursor-pointer whitespace-nowrap">
          Terms & Conditions
        </li>
      </ul>
    </footer>
  );
};

export default Footer;