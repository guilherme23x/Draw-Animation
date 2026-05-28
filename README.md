# Draw Animation
<img src="https://i.pinimg.com/originals/35/b1/1b/35b11b56297c23049221e22ed3d54057.png" />

<br>
A robust web-based vector animation and drawing editor built with **Next.js**, **React**, and **HTML5 Canvas**. It allows the creation of fluid animations with point interpolation, layer management in the timeline, stroke stabilization, and high-resolution video export.

## 🚀 Main Features

- **Drawing Tools**: Freehand drawing with dynamic stroke stabilization, geometric shapes insertion (circles, squares, and triangles), and vector NODE editing (interactive Bezier curves).
- **Layer System and Timeline**: Create, hide, and delete multiple layers. Set unique colors and delay layers individually to orchestrate animation timing.
- **Dynamic Keyframes and Interpolation**: Drawn nodes are recorded with timestamps, and the engine creates smooth motion interpolation in real-time.
- **Import and Export**: Save the exact state of your project to a `.json` file or render your creations smoothly (up to 4K) to a `.webm` video format.
- **Reference Sketch (Onion Skinning/Tracing)**: Upload sketches with adjustable opacity to guide your strokes.
- **Light/Dark Mode**: Smoothly toggle the main canvas background theme for a better workflow.

## 🛠️ Technologies Used

- Next.js (App Router)
- React
- HTML5 Canvas API
- Tailwind CSS
- Lucide React (Icons)

## ⚙️ How to Run the Project Locally

First, make sure you have Node.js installed. Then, clone the repository and install the dependencies:

```bash
npm install
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
