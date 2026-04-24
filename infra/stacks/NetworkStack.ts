import { StackContext, Vpc } from 'sst/constructs';

export function NetworkStack({ stack }: StackContext) {
  // TODO: confirm CIDR block and AZ count with YCompany before deploy
  // TODO: verify NAT Gateway count (1 per AZ in prod, 1 shared in staging)

  const vpc = new Vpc(stack, 'RIMSSVpc', {
    // SST v3 Ion wraps aws-cdk-lib Vpc
    // Default: 2 AZs, public + private subnets, 1 NAT Gateway
  });

  stack.addOutputs({
    VpcId: vpc.vpcId
  });

  return { vpc };
}
