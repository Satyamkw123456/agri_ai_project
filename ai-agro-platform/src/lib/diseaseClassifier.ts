import '@tensorflow/tfjs';
import * as mobilenet from '@tensorflow-models/mobilenet';

let model: mobilenet.MobileNet | null = null;

// TODO: replace generic ImageNet weights with a model fine-tuned on PlantVillage+PlantDoc+PlantWild for actual disease classes
// see https://arxiv.org/abs/2508.10817 for the reference architecture and reported 94.7% accuracy.
export async function classifyLeaf(imageElement: HTMLImageElement | HTMLCanvasElement): Promise<{ className: string; confidence: number }[]> {
  if (!model) {
    // Lazy-load the MobileNet model on first use
    model = await mobilenet.load();
  }
  
  // The MobileNet API returns an array of top classes and probabilities
  const predictions = await model.classify(imageElement, 3); // top 3
  
  return predictions.map(p => ({
    className: p.className,
    // Convert probability to percentage and format to 1 decimal place
    confidence: Math.round(p.probability * 1000) / 10
  }));
}
