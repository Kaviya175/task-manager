import { a, defineData, type ClientSchema } from '@aws-amplify/backend'
const schema = a.schema({
  Task: a.model({ title: a.string().required(), completed: a.boolean().default(false), priority: a.enum(['low', 'medium', 'high']), dueDate: a.date() }).authorization(allow => [allow.owner()]),
  Profile: a.model({ displayName: a.string().required() }).authorization(allow => [allow.owner()]),
})
export type Schema = ClientSchema<typeof schema>
export const data = defineData({ schema, authorizationModes: { defaultAuthorizationMode: 'userPool' } })
