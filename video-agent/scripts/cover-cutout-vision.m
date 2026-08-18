#import <AppKit/AppKit.h>
#import <CoreImage/CoreImage.h>
#import <Vision/Vision.h>

int main(int argc, const char *argv[]) {
  @autoreleasepool {
    if (argc != 3) {
      fprintf(stderr, "usage: cover-cutout-vision <input-image> <output-png>\n");
      return 2;
    }

    NSURL *inputURL = [NSURL fileURLWithPath:[NSString stringWithUTF8String:argv[1]]];
    NSURL *outputURL = [NSURL fileURLWithPath:[NSString stringWithUTF8String:argv[2]]];
    CIImage *source = [CIImage imageWithContentsOfURL:inputURL];
    if (source == nil) {
      fprintf(stderr, "unable to read input image\n");
      return 3;
    }

    VNGeneratePersonSegmentationRequest *request = [[VNGeneratePersonSegmentationRequest alloc] init];
    request.qualityLevel = VNGeneratePersonSegmentationRequestQualityLevelAccurate;
    request.outputPixelFormat = kCVPixelFormatType_OneComponent8;
    request.usesCPUOnly = YES;

    VNImageRequestHandler *handler = [[VNImageRequestHandler alloc] initWithCIImage:source options:@{}];
    NSError *requestError = nil;
    if (![handler performRequests:@[request] error:&requestError]) {
      fprintf(stderr, "person segmentation failed: %s\n", requestError.localizedDescription.UTF8String);
      return 4;
    }

    VNPixelBufferObservation *observation = request.results.firstObject;
    if (observation == nil) {
      fprintf(stderr, "person segmentation returned no mask\n");
      return 5;
    }

    CIImage *mask = [CIImage imageWithCVPixelBuffer:observation.pixelBuffer];
    CGFloat scaleX = source.extent.size.width / mask.extent.size.width;
    CGFloat scaleY = source.extent.size.height / mask.extent.size.height;
    mask = [[mask imageByApplyingTransform:CGAffineTransformMakeScale(scaleX, scaleY)] imageByCroppingToRect:source.extent];

    CIImage *clear = [[CIImage imageWithColor:[CIColor clearColor]] imageByCroppingToRect:source.extent];
    CIFilter *blend = [CIFilter filterWithName:@"CIBlendWithMask"];
    [blend setValue:source forKey:kCIInputImageKey];
    [blend setValue:clear forKey:kCIInputBackgroundImageKey];
    [blend setValue:mask forKey:kCIInputMaskImageKey];

    CIContext *context = [CIContext contextWithOptions:@{kCIContextUseSoftwareRenderer: @NO}];
    CGImageRef rendered = [context createCGImage:blend.outputImage fromRect:source.extent];
    if (rendered == nil) {
      fprintf(stderr, "unable to render cutout\n");
      return 6;
    }

    NSBitmapImageRep *bitmap = [[NSBitmapImageRep alloc] initWithCGImage:rendered];
    CGImageRelease(rendered);
    NSData *png = [bitmap representationUsingType:NSBitmapImageFileTypePNG properties:@{}];
    if (png == nil) {
      fprintf(stderr, "unable to encode PNG\n");
      return 7;
    }

    [[NSFileManager defaultManager] createDirectoryAtURL:outputURL.URLByDeletingLastPathComponent
                              withIntermediateDirectories:YES
                                               attributes:nil
                                                    error:nil];
    NSError *writeError = nil;
    if (![png writeToURL:outputURL options:NSDataWritingAtomic error:&writeError]) {
      fprintf(stderr, "unable to write cutout: %s\n", writeError.localizedDescription.UTF8String);
      return 8;
    }

    printf("cutout ready: %s\n", outputURL.path.UTF8String);
    return 0;
  }
}
