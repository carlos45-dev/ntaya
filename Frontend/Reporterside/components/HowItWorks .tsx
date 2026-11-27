import Image from "next/image";

// Change each image path when the other illustrations are ready
const steps = [
  {
    image: "/location.png",
    title: "Tell us where it is",
    text: "Share a photo and the location of the illegal dump site.",
  },
  {
    image: "/email.png",
    title: "Your report reaches the authorities",
    text: "We check the location and pass the report to the relevant authorities.",
  },
  {
    image: "/clean.png",
    title: "Help keep your community clean",
    text: "Every report helps show where cleanup is needed.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-white py-16 lg:py-24">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <h2 className="text-center text-3xl lg:text-4xl font-bold tracking-tight text-[#228B22] mb-12 lg:mb-16">
          How it works
        </h2>

        <div className="grid gap-8 lg:grid-cols-3 lg:gap-10">
          {steps.map((step) => (
            <div
              key={step.title}
              className="grid w-full max-w-sm grid-cols-[7rem_minmax(0,1fr)] items-center gap-4 justify-self-center"
            >
              <div className="relative h-36 w-28">
                <Image
                  src={step.image}
                  alt=""
                  fill
                  sizes="112px"
                  className="object-contain"
                />
              </div>
              <div className="min-w-0">
                <h3 className="mb-3 text-xl font-semibold text-balance text-[#228B22]">
                  {step.title}
                </h3>
                <p className="text-base leading-relaxed text-gray-600">
                  {step.text}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}