import { SSTConfig } from 'sst';
import { NetworkStack } from './stacks/NetworkStack';
import { DatabaseStack } from './stacks/DatabaseStack';
import { SearchStack } from './stacks/SearchStack';
import { ApiStack } from './stacks/ApiStack';
import { FrontendStack } from './stacks/FrontendStack';

export default {
  config(_input) {
    return {
      name: 'rimss',
      region: 'eu-west-1', // TODO: confirm region with YCompany before deploy
    };
  },
  stacks(app) {
    app.stack(NetworkStack);
    app.stack(DatabaseStack);
    app.stack(SearchStack);
    app.stack(ApiStack);
    app.stack(FrontendStack);
  }
} satisfies SSTConfig;
