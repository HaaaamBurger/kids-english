/*
  Behind the student's screens: our winter world as a still picture (the snowy islands of the map).
  A picture, not the 3D scene: it loads at once and leaves the phone's power to the game.
*/
export const WorldBackdrop = () => (
  <div
    aria-hidden="true"
    className="fixed inset-0 -z-10 bg-[#cfe0f7] bg-[url(/covers/winter-world.webp)] bg-cover bg-center"
  />
);
