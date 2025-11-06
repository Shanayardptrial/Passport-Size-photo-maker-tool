import React, { useState, useCallback } from 'react';
import { processImageWithGemini } from './services/geminiService';
import ImageUploader from './components/ImageUploader';
import ImageCropper from './components/ImageCropper';
import PhotoSheet from './components/PhotoSheet';
import Spinner from './components/Spinner';
import { CameraIcon } from './components/icons';
import QuantityModal from './components/QuantityModal';

type Step = 'upload' | 'crop' | 'finalize';

const App: React.FC = () => {
    const [step, setStep] = useState<Step>('upload');
    const [originalImage, setOriginalImage] = useState<string | null>(null);
    const [croppedImage, setCroppedImage] = useState<string | null>(null);
    const [finalImage, setFinalImage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [photoCount, setPhotoCount] = useState<number>(6);
    const [isQuantityModalOpen, setIsQuantityModalOpen] = useState<boolean>(false);

    const handleImageUpload = (imageDataUrl: string) => {
        setOriginalImage(imageDataUrl);
        setStep('crop');
        setError(null);
    };

    const addBorderToImage = (dataUrl: string): Promise<string> => {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    return reject(new Error('Could not get canvas context'));
                }
    
                canvas.width = img.width;
                canvas.height = img.height;
    
                ctx.drawImage(img, 0, 0);
    
                ctx.strokeStyle = '#ef4444'; // A subtle red color
                ctx.lineWidth = 3; // 3px border width
                ctx.strokeRect(1.5, 1.5, canvas.width - 3, canvas.height - 3);
    
                resolve(canvas.toDataURL('image/png'));
            };
            img.onerror = (err) => {
                reject(new Error('Failed to load image for border processing.'));
            };
            img.src = dataUrl;
        });
    };

    const handleCropComplete = async (croppedDataUrl: string) => {
        setCroppedImage(croppedDataUrl);
        setIsLoading(true);
        setError(null);
        try {
            const processedImage = await processImageWithGemini(croppedDataUrl);
            const imageWithBorder = await addBorderToImage(processedImage);
            setFinalImage(imageWithBorder);
            setIsQuantityModalOpen(true);
        } catch (e) {
            console.error(e);
            setError('Failed to process image with AI or add border. Please try again.');
            setStep('crop');
        } finally {
            setIsLoading(false);
        }
    };

    const handleQuantityConfirm = (count: number) => {
        setPhotoCount(count);
        setIsQuantityModalOpen(false);
        setStep('finalize');
    };

    const handleReset = useCallback(() => {
        setStep('upload');
        setOriginalImage(null);
        setCroppedImage(null);
        setFinalImage(null);
        setIsLoading(false);
        setError(null);
        setPhotoCount(6);
    }, []);
    
    const handleBackToCrop = useCallback(() => {
        setStep('crop');
        setFinalImage(null);
    }, []);

    const renderContent = () => {
        if (isLoading) {
            return (
                <div className="flex flex-col items-center justify-center text-center p-8 bg-gray-950/50 backdrop-blur-sm rounded-lg shadow-xl shadow-cyan-900/50 border border-cyan-800">
                    <Spinner />
                    <p className="mt-4 text-lg text-cyan-300 [text-shadow:0_0_8px_theme(colors.cyan.500)]">AI is working its magic...</p>
                    <p className="text-sm text-gray-400">Processing image and adding final touches.</p>
                </div>
            );
        }

        switch (step) {
            case 'upload':
                return <ImageUploader onImageUpload={handleImageUpload} />;
            case 'crop':
                if (!originalImage) return null;
                return <ImageCropper imageSrc={originalImage} onCropComplete={handleCropComplete} onCancel={handleReset} />;
            case 'finalize':
                if (!finalImage) return null;
                return <PhotoSheet 
                            processedImage={finalImage} 
                            photoCount={photoCount} 
                            setPhotoCount={setPhotoCount}
                            onStartOver={handleReset}
                            onBack={handleBackToCrop}
                        />;
        }
    };

    return (
        <div className="min-h-screen bg-black bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-gray-900 via-black to-black text-gray-200 flex flex-col items-center p-4 sm:p-6 lg:p-8">
            <header className="w-full max-w-5xl text-center mb-8">
                <div className="flex items-center justify-center gap-4">
                    <CameraIcon className="w-10 h-10 text-cyan-400" />
                    <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-fuchsia-500 [text-shadow:0_0_10px_theme(colors.cyan.500)]">
                        Ali Passport Photo Generator
                    </h1>
                </div>
                <p className="mt-2 text-md text-gray-400">
                    Created By Aliafzal Contact us: aliafzalseo@gmail.com
                </p>
            </header>
            
            <main className="w-full max-w-5xl">
                {error && (
                    <div className="bg-red-900/50 border border-red-600 text-red-300 px-4 py-3 rounded-lg relative mb-6 text-center shadow-lg shadow-red-600/20" role="alert">
                        <strong className="font-bold">Error: </strong>
                        <span className="block sm:inline">{error}</span>
                    </div>
                )}
                {renderContent()}
            </main>
            
            {finalImage && (
                <QuantityModal
                    isOpen={isQuantityModalOpen}
                    onConfirm={handleQuantityConfirm}
                    initialCount={photoCount}
                />
            )}
        </div>
    );
};

export default App;