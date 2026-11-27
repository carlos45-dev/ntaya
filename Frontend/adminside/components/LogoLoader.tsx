import Image from "next/image";

type LogoLoaderProps = {
  className?: string;
};

export default function LogoLoader({ className = "" }: LogoLoaderProps) {
  return (
    <span
      aria-label="Loading"
      className={`logo-loader ${className}`}
      role="status"
    >
      <span className="logo-loader__image">
        <Image alt="" className="h-full w-full object-cover" fill priority src="/logo.png" />
        <span aria-hidden="true" className="logo-loader__overlay" />
      </span>
      <span aria-hidden="true" className="logo-loader__ring" />
    </span>
  );
}
