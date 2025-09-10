import { runMigration } from './migration';

// Execute esta função uma vez para migrar os dados
runMigration().then(result => {
  console.log('Migração concluída:', result);
});