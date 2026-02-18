'use client';

import { useState, useEffect, useRef } from 'react';
import { Cloud, X, Loader2, Image as ImageIcon } from 'lucide-react';

interface CloudinaryPickerProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  folder?: string;
}

export function CloudinaryPicker({ value, onChange, label = 'Image', folder = 'will-napolini' }: CloudinaryPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [images, setImages] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = 'will-napolini'; // You need to create this in Cloudinary dashboard

  // Fetch images from Cloudinary using their public API (client-side)
  const fetchImages = async () => {
    setIsLoading(true);
    try {
      // Using Cloudinary's client-side image list (requires public delivery type)
      const response = await fetch(
        `https://res.cloudinary.com/${cloudName}/image/list/${folder}.json`
      );
      
      if (response.ok) {
        const data = await response.json();
        setImages(data.resources || []);
      } else {
        // If the list doesn't exist, just show empty state
        setImages([]);
      }
    } catch (error) {
      console.error('Failed to fetch images:', error);
      setImages([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchImages();
    }
  }, [isOpen]);

  // Handle file upload using unsigned upload preset
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', uploadPreset);
      formData.append('folder', folder);

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        {
          method: 'POST',
          body: formData,
        }
      );

      const data = await response.json();
      if (data.secure_url) {
        onChange(data.secure_url);
        setIsOpen(false);
        fetchImages(); // Refresh list
      } else {
        throw new Error(data.error?.message || 'Upload failed');
      }
    } catch (error) {
      console.error('Upload failed:', error);
      alert('Upload failed. Make sure you have an unsigned upload preset named "will-napolini" in your Cloudinary dashboard.');
    } finally {
      setIsUploading(false);
    }
  };

  // Select existing image
  const handleSelect = (url: string) => {
    onChange(url);
    setIsOpen(false);
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs text-gray-400">{label}</label>
      
      {/* Current Image Preview */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <input
            type="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://res.cloudinary.com/..."
            className="w-full px-3 py-2.5 pr-10 rounded-lg bg-white/5 border border-white/10 text-sm focus:border-accent-green focus:outline-none"
          />
        </div>
        
        {/* Cloudinary Button */}
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="px-3 py-2 rounded-lg bg-white/10 border border-white/10 hover:bg-white/20 transition-colors flex items-center gap-2 text-sm"
          title="Open Cloudinary"
        >
          <Cloud className="w-4 h-4 text-accent-blue" />
        </button>
      </div>

      {/* Image Preview */}
      {value && (
        <div className="relative w-32 h-20 rounded-lg overflow-hidden bg-white/5">
          <img
            src={value}
            alt="Preview"
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
          <button
            type="button"
            onClick={() => onChange('')}
            className="absolute top-1 right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center"
          >
            <X className="w-3 h-3 text-white" />
          </button>
        </div>
      )}

      {/* Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setIsOpen(false)} />
          
          <div className="relative w-full max-w-4xl max-h-[80vh] glass-card rounded-2xl overflow-hidden flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Cloud className="w-5 h-5 text-accent-blue" />
                <h3 className="font-semibold">Cloudinary Media</h3>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Upload Area */}
            <div className="p-4 border-b border-white/10">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUpload}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="w-full py-4 rounded-xl border-2 border-dashed border-white/20 hover:border-accent-blue/50 transition-colors flex flex-col items-center gap-2 disabled:opacity-50"
              >
                {isUploading ? (
                  <><Loader2 className="w-6 h-6 animate-spin" /><span className="text-sm">Uploading...</span></>
                ) : (
                  <>
                    <ImageIcon className="w-6 h-6 text-gray-400" />
                    <span className="text-sm text-gray-400">Click to upload a new image</span>
                  </>
                )}
              </button>
            </div>

            {/* Gallery */}
            <div className="flex-1 overflow-y-auto p-4">
              {isLoading ? (
                <div className="flex items-center justify-center h-40">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
              ) : images.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-40 text-gray-400">
                  <ImageIcon className="w-8 h-8 mb-2 opacity-50" />
                  <p className="text-sm">No images yet</p>
                  <p className="text-xs">Upload an image to get started</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                  {images.map((image, index) => (
                    <button
                      key={image.public_id || index}
                      onClick={() => handleSelect(image.secure_url || image.url)}
                      className="aspect-square rounded-lg overflow-hidden border border-white/10 hover:border-accent-green transition-colors group relative"
                    >
                      <img
                        src={image.secure_url || image.url}
                        alt={image.public_id || `Image ${index}`}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <span className="text-xs text-white">Select</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            
            {/* Help text */}
            <div className="p-3 border-t border-white/10 text-center">
              <p className="text-xs text-gray-500">
                💡 Create an <strong>unsigned upload preset</strong> named "will-napolini" in Cloudinary Settings → Upload
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}