import { StackContext, use } from 'sst/constructs';
import { NetworkStack } from './NetworkStack';
import * as opensearch from 'aws-cdk-lib/aws-opensearchservice';
import * as ec2 from 'aws-cdk-lib/aws-ec2';

export function SearchStack({ stack }: StackContext) {
  const { vpc } = use(NetworkStack);

  // TODO: confirm data node count and instance type with capacity planning
  // TODO: for >50K SKUs, increase dataNodes to 3 and use r6g.large.search
  // TODO: enable encryption at rest and node-to-node encryption before deploy

  const searchDomain = new opensearch.Domain(stack, 'RIMSSSearch', {
    version: opensearch.EngineVersion.OPENSEARCH_2_11,
    vpc,
    vpcSubnets: [{ subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS }],
    capacity: {
      dataNodes: 1,
      dataNodeInstanceType: 't3.small.search', // TODO: scale up for prod
    },
    // TODO: define accessPolicies before deploy
  });

  stack.addOutputs({
    SearchDomainEndpoint: searchDomain.domainEndpoint,
  });

  return { searchDomain };
}
