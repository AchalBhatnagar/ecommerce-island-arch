import { StackContext, use } from 'sst/constructs';
import { NetworkStack } from './NetworkStack';
import * as rds from 'aws-cdk-lib/aws-rds';
import * as ec2 from 'aws-cdk-lib/aws-ec2';

export function DatabaseStack({ stack, app }: StackContext) {
  const { vpc } = use(NetworkStack);

  // TODO: set instanceType based on environment (t3.medium staging, r6g.large prod)
  // TODO: enable Multi-AZ for production (multiAz: true)
  // TODO: confirm backup retention period with YCompany (default 7 days)

  const dbInstance = new rds.DatabaseInstance(stack, 'RIMSSPostgres', {
    engine: rds.DatabaseInstanceEngine.postgres({ version: rds.PostgresEngineVersion.VER_15 }),
    instanceType: ec2.InstanceType.of(ec2.InstanceClass.T3, ec2.InstanceSize.MEDIUM),
    vpc,
    multiAz: app.stage === 'prod',
    allocatedStorage: 20,
    databaseName: 'rimss',
    // TODO: store credentials in AWS Secrets Manager — reference here as secret
  });

  // RDS Proxy — absorbs viral plugin traffic spikes (see Solution Approach §5.1)
  // TODO: configure proxy IAM role before deploy
  const proxy = new rds.DatabaseProxy(stack, 'RIMSSRdsProxy', {
    proxyTarget: rds.ProxyTarget.fromInstance(dbInstance),
    vpc,
    // TODO: set dbProxyName, secrets, requireTLS: true
  } as any);

  stack.addOutputs({
    DbEndpoint: dbInstance.dbInstanceEndpointAddress,
    ProxyEndpoint: proxy.endpoint,
  });

  return { dbInstance, proxy };
}
