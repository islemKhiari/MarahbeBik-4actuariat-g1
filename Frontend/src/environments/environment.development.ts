export const environment = {
  production: false,
  apiUrl: 'http://localhost:8089/api',
  keycloak: {
    url: 'http://localhost:8099',
    realm: 'MarhbaBiik',
    // À confirmer dans votre console Keycloak (client public avec PKCE S256, sans secret)
    clientId: 'marhbabiik-frontend',
  },
};
