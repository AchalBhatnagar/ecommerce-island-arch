import { StackContext } from 'sst/constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';

export function FrontendStack({ stack }: StackContext) {
  // S3 bucket hosts plugin bundles + import-map.json
  // This replaces the local plugin-server in production
  // TODO: enable bucket versioning for rollback capability
  // TODO: configure bucket policy to restrict to CloudFront OAC only

  const pluginBucket = new s3.Bucket(stack, 'RIMSSPluginBucket', {
    publicReadAccess: false,
    // TODO: set cors for plugin-server replacement
  });

  // CloudFront distribution serves plugin bundles globally
  // CDN invalidation on import-map.json = plugin rollout in ~30s (see Solution Approach §3.2.1)
  // TODO: set cache TTL for plugin bundles (content-hash busted = 30 days)
  // TODO: set cache TTL for import-map.json (no hash = short TTL, e.g., 60s)
  const pluginCdn = new cloudfront.Distribution(stack, 'RIMSSPluginCDN', {
    defaultBehavior: {
      origin: new origins.S3Origin(pluginBucket),
      cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
    }
  });

  // TODO: Next.js shell on ECS Fargate also sits behind CloudFront
  // TODO: configure PLUGIN_SERVER_URL env var to point to CloudFront distribution

  stack.addOutputs({
    PluginCdnUrl: `https://${pluginCdn.distributionDomainName}`,
    PluginBucketName: pluginBucket.bucketName,
  });

  return { pluginBucket, pluginCdn };
}
