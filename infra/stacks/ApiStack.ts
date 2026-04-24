import { StackContext, use } from 'sst/constructs';
import { NetworkStack } from './NetworkStack';
import { DatabaseStack } from './DatabaseStack';
import * as ecs from 'aws-cdk-lib/aws-ecs';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as elbv2 from 'aws-cdk-lib/aws-elasticloadbalancingv2';

export function ApiStack({ stack }: StackContext) {
  const { vpc } = use(NetworkStack);
  const { proxy } = use(DatabaseStack);

  // ECS Fargate Cluster — no cold starts (see DAR §3.1)
  // TODO: configure task execution IAM role before deploy
  // TODO: set CPU/memory per task based on load test results

  const cluster = new ecs.Cluster(stack, 'RIMSSCluster', { vpc });

  const taskDef = new ecs.FargateTaskDefinition(stack, 'RIMSSApiTask', {
    cpu: 512,    // TODO: confirm with load testing
    memoryLimitMiB: 1024,
  });

  taskDef.addContainer('ApiContainer', {
    // TODO: replace with actual ECR image URI before deploy
    image: ecs.ContainerImage.fromRegistry('node:20-alpine'),
    portMappings: [{ containerPort: 4000 }],
    environment: {
      NODE_ENV: 'production',
      // TODO: inject DB_URL from Secrets Manager (RDS Proxy endpoint)
      // TODO: inject OPENSEARCH_URL from SearchStack output
    },
    // TODO: configure AWS X-Ray sidecar container for distributed tracing
    logging: ecs.LogDrivers.awsLogs({ streamPrefix: 'rimss-api' }),
  });

  // ALB — terminates TLS, routes to Fargate tasks
  // TODO: attach SSL certificate from ACM before deploy
  const alb = new elbv2.ApplicationLoadBalancer(stack, 'RIMSSAlb', {
    vpc,
    internetFacing: true,
  });

  stack.addOutputs({
    AlbDnsName: alb.loadBalancerDnsName,
  });

  return { cluster, alb };
}
