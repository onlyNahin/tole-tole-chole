import React from 'react';

export default function ProfileGallery({ images, name }: { images?: string[]; name: string }) {
  if (!images?.length) return null;
  return <div className="grid grid-cols-2 gap-2 my-4">
    {images.map((image, index) => <img key={index} src={image} alt={name + ' — ' + (index + 1)} loading="lazy" className="w-full aspect-square object-cover rounded-xl" />)}
  </div>;
}
