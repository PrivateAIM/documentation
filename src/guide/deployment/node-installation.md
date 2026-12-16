# FLAME Node Deployment

This section will provide instructions for deploying the FLAME node software on your server.

**These instructions assume that you have done the following:**

- [Node has been registered in the Hub UI](./node-registration#creating-a-node-in-the-hub)
- [Credentials for your node's client were generated and saved](./node-registration#client-credentials)
- [A keypair was generated](./node-registration#crypto) and the private key was saved as `private_key.pem`

## Requirements

### Hardware

- 8 cores
- 16GB (minimum) - 32GB (recommended) RAM
- 100GB storage

### Networking

- Outbound HTTPS (443) access to the Hub and container registries; no inbound access from the internet is required
- Port 443 reachable from the networks of your local node staff (for the Node UI) and SSH for administration
- A hostname that directs to the server running the FLAME Node software

See [Security & Operations](./node-security#network) for the full list of connections.

### Software

::: tip A quick start guide to installing microk8s and Helm can be found
[in our microk8s Quickstart guide](./microk8s-quickstart).
:::

#### Kubernetes

Kubernetes (also known as k8s) is a container management software package which allows for rapid deployment and scaling
of multiple applications and service. There are multiple distributions of k8s available for a variety of system
configurations. The only requirement for the FLAME Node software is that a network plugin (e.g. Calico)
is installed in your k8s installation to allow for network policy management. Additionally, the DNS provider in your
cluster must use the standard `k8s-app: kube-dns` label on its pods (e.g. CoreDNS or kube-dns deployed via kubeadm).
This label is required so that analysis pods can resolve internal service names through the cluster DNS. Most standard
Kubernetes distributions — including microk8s, kubeadm, EKS, GKE, AKS, and k3s — use this label by default. You can
verify this with:

  ```bash
  kubectl get pods -n kube-system -l k8s-app=kube-dns
  ```

If this returns no pods, your DNS provider uses a non-standard label and network policy enforcement for analysis pods
will not work correctly.The following distributions have been tested for use with the Node software:

- [microk8s](https://microk8s.io/docs/getting-started)
- [minikube](https://minikube.sigs.k8s.io/docs/start/?arch=%2Fwindows%2Fx86-64%2Fstable%2F.exe+download)
- [Kubernetes](https://kubernetes.io/docs/setup/)

#### Helm

The FLAME Node software package is a compilation of multiple services working together which require several
configuration parameters to be properly set during installation. [Helm](https://helm.sh/) is k8s application management
tool that simplifies deploying complex software. It enables one to easily install, update, or rollback multi-service
software and we highly recommend using this tool for installing the FLAME Node.
[See the Helm website](https://helm.sh/docs/intro/install/) for instructions on how to install Helm on your system.

## Preparation

In order to deploy a node, you will need the following pieces of information from the Hub:

1. Client ID
2. Client Secret (not hashed!)
3. Private Key

With this information, you can provide the required Helm configuration values in two ways:

If you are using the GitHub repository, a sample `values.yaml` file is included in the `charts/flame-node/` directory.
It can be edited as needed. Alternatively, you may create a new `values.yaml` file.

If you are installing via the Helm repository, you need to create your own `values.yaml` file (e.g. `my-values.yaml`).
This file is not provided automatically and can be stored anywhere locally. It is passed to Helm using the `-f` option.

Here is a minimal example of a `values.yaml` file:

```yaml
expose:
    type: "ingress"
    hostname: https://your.node.ui.domain.com

hub:
    auth:
        clientId: <Client ID>
        clientSecret: <Client Secret>
    crypto:
        privateKey: |
            -----BEGIN PRIVATE KEY-----
            myExamplePrivateKey
            -----END PRIVATE KEY-----
```

Be sure to set the `expose.type` to either "ingress" or "gateway" in your values file, otherwise, your hostname will not
resolve.

The crypto private key can also be provided using an existing secret. For more information on how to do this,
see [Using an Existing Secret for the Crypto Private Key](./node-troubleshooting#using-an-existing-secret-for-the-crypto-private-key).

### Routing

Most kubernetes distributions previously used only the Ingress API for routing traffic, but that has been recently
frozen in favor of the new [Gateway API](https://gateway-api.sigs.k8s.io/). Currently, our helm charts are designed to
support both APIs, but the user must choose one of the APIs to use when deploying the helm chart. We suggest using
"ingress" if you are unsure.

Though the Gateway API is the currently accepted standard and recommended API to use, it is not automatically included
in all kubernetes distributions. Users should follow this
[guide for installing the Gateway API](https://gateway-api.sigs.k8s.io/guides/getting-started/#installing-gateway-api)
if they haven't done so already and wish to use this API.

If you are not sure whether this API is already installed in your kubernetes installation, run the following commands:

```bash
kubectl get crd gateways.gateway.networking.k8s.io
kubectl get crd httproutes.gateway.networking.k8s.io
kubectl get gatewayclass
```

If either command gives an error or returns `NotFound`/`Unhandled Error`, then they are not installed and you cannot use
the "gateway" option for `.expose.type`.

Further routing options are set under `expose`:

* `expose.ingress.className` selects the IngressClass (e.g. `nginx`) if your cluster has no default one.
* `expose.tls.secretName` names the TLS secret for the hostname.
* `expose.gateway.external: true` together with `expose.gateway.parentRef` attaches the node's routes to an existing
  Gateway instead of creating one.
* `expose.gateway.nginxGatewayFabric.enabled: true` adds the policies the node needs when the Gateway uses NGINX
  Gateway Fabric (larger upload size and timeouts for the SeaweedFS admin route, larger proxy and header buffers for
  the Node UI's session cookies). With another Gateway implementation, configure the equivalent settings on the
  Gateway yourself.

The [`values.yaml`](https://github.com/PrivateAIM/helm/blob/master/charts/flame-node/values.yaml) of the chart
describes all options.

### Authentication

The FLAME Node does not run its own identity provider. All authentication goes through the Hub's identity service
(Authup):

* **Node UI users** log in with their Hub account, using the `hub.auth.clientId`/`hub.auth.clientSecret` credentials
  configured in the [Preparation](#preparation) step above.
* **Node services** (Hub Adapter, Pod Orchestrator, etc.) authenticate with the same node client and verify incoming
  tokens against the Hub's public keys (JWKS).
* **Analyses** receive a token for their own Hub-managed client, which the Pod Orchestrator obtains from the Hub when
  it starts the analysis.

::: info Upgrading from chart versions before 1.3
Chart versions before 1.3 deployed a bundled Keycloak instance. It has been removed, along with the `keycloakx`,
`keycloak-postgresql`, `keycloakClientSecrets` and `offline` values. Remove these from your values file when
upgrading. The PVC of the former Keycloak database is not deleted automatically and can be removed manually.
:::

::: tip Allowed Redirect URI
For Hub-based login to work, make sure the **Allowed Redirect URI** is also set on your node's client in the Hub —
see [Client Credentials](./node-registration#client-credentials).
:::

If you want to give your users an additional way to log in (e.g. with your institution's own Keycloak, Google, or
another OIDC provider) instead of Hub-native credentials, add it centrally for your realm using the Hub's
[Identity Providers](../admin/identity-providers) admin panel. This applies to every node registered under that realm,
so it is configured once at the Hub level rather than per node.

#### Role-Based Access Control (RBAC)

The node software package supports restricting the actions of certain users with access to the Node UI via RBAC. A user
can have one of three roles with the following names and permissions:

* **steward**: can modify/create data stores, but cannot start/stop/delete analyses or view their logs
* **researcher**: can start/stop/delete analyses and view their logs, but cannot modify data stores
* **admin**: full access

Because the Node UI login goes through the Hub, these roles are read from the Hub token. By default, the claim
`global_access.roles` is used, i.e. the roles are **global roles in the Hub** and are assigned to users by the Hub
operator. The role names can be modified in your `my-values.yaml`:

```yaml
rbac:
    roleClaimName: "global_access.roles"
    adminRole: "admin"
    stewardRole: "steward"
    researcherRole: "researcher"
```

::: warning Role Claim Name
The `roleClaimName` value is specific for how roles are provided in the JWT issued by the Hub, and should not be
modified.
:::

::: info Disabling RBAC
If you have no need for RBAC, it can be disabled by setting `roleClaimName` to an empty string, but this will enable
full functionality to all users.
:::

## Installation

At this point, you should have a custom values file (e.g. `my-values.yaml`) which contains the client credentials and
private key for your node. If you have all of this information, then you can proceed with deploying the FLAME Node by
either using the FLAME repo <u>**OR**</u> cloning the Github repository.

::: info Note The Helm release name `flame-node` is used in the following examples, but any release name can be used in
place of it.
:::

### Using the FLAME repo

The FLAME helm repository can be added to your list of available repos and then used to deploy the node software. First,
add the FLAME repo:

```bash
helm repo add flame https://PrivateAIM.github.io/helm
```

Deploy the FLAME Node using your values file

```bash
helm install --namespace <NAMESPACE> flame-node -f my-values.yaml flame/flame-node
```

### Using the GitHub Repository

Users can clone the FLAME Node Helm charts by cloning the
`helm` [repository](https://github.com/PrivateAIM/helm) from GitHub. The `charts/flame-node/` directory contains the
parent helm chart used for the deployment.

```bash
git clone https://github.com/PrivateAIM/helm.git
```

Navigate to the FLAME Node helm chart directory and download its sub-charts. Repeat this after every `git pull`, as it also removes
sub-charts that are no longer used:

```bash
cd helm/charts/flame-node/
helm dependency update
```

Then you can deploy the FLAME Node using this local helm chart:

```bash
helm install flame-node -f my-values.yaml .
```

::: warning Startup Time Several services are deployed as part of this Helm chart and some need to execute
initialization containers in order to properly import the configuration. This can cause the `helm install` to hang for a
few minutes while everything is deployed and verified, so please have patience during this step and do not prematurely
cancel the command.
:::

### Verify Installation

To confirm that the deployment was successful and the node can communicate with the Hub, you can run a demo analysis.
This involves connecting a datastore, creating a project in the Hub, and executing a predefined demo analysis. See
the [Demo Instance guide](../user/demo) for full step-by-step instructions.

## Upgrading to Chart 1.6

Chart 1.6 replaces the Java message broker and its MongoDB with the new node messenger. Upgrade to **1.6.1 or later**
and skip 1.6.0, because upgrading an existing node to 1.6.0 with Flux fails.

::: danger Agree on a Date With All Sites
A node with the Java message broker and a node with the new messenger cannot exchange messages, and nothing reports the
loss. All sites switch on the date announced by the Hub operator. Do not run analyses across several nodes from that
date until the last site has switched.
:::

### Before the Upgrade

1. **Node key:** the messenger only starts with a key on the curve P-256. Keys generated in the Hub UI always are. Check
   a key you created yourself, the output must contain `prime256v1`:

   ```bash
   openssl pkey -in private_key.pem -noout -text | grep 'ASN1 OID'
   ```

   If it is on another curve, [generate a new key pair in the Hub](./node-registration#crypto) and update the Secret.
2. **Realm:** `hub.auth.userRealm` must be the realm in which the Hub client of your node is registered.
3. **Storage:** the messenger needs a volume of 100 MiB. Without
   `messageBroker.persistence.storageClass` it uses the default storage class.
4. **Values file:** remove `mongodb`, `messageBroker.common`, `messageBroker.broker` and `messageBroker.replicaCount`.
   Check your own `messageBroker` overrides of the image, environment, probes and security contexts, as they were
   written for the Java message broker.
5. **Image mirror:** if you pull the images from your own registry, add `privateaim/node`.
6. **Analyses:** let running analyses finish or stop them. An analysis that runs during the upgrade receives no messages
   afterwards and must be restarted.

### Upgrade

With the FLAME repo:

```bash
helm repo update
helm upgrade --namespace <NAMESPACE> flame-node flame/flame-node -f my-values.yaml --version 1.6.1
```

With a clone of the GitHub repository:

```bash
cd helm/charts/flame-node/
git pull
helm dependency update
helm upgrade --namespace <NAMESPACE> flame-node . -f my-values.yaml
```

::: warning Error: cannot patch "flame-node-mongodb" with kind StatefulSet
The clone still contains the old MongoDB sub-chart, which `git pull` does not remove. Run `helm dependency update` and
upgrade again.
:::

Solutions for other errors are listed in the
[release notes of 1.6.1](https://github.com/PrivateAIM/helm/releases/tag/flame-node-1.6.1).

### After the Upgrade

Check that the messenger is running:

```bash
kubectl -n <NAMESPACE> rollout status deploy/flame-node-node-message-broker
```

The volume of the MongoDB is not deleted automatically. Once the node works as expected, you can remove it. This cannot be
undone:

```bash
kubectl -n <NAMESPACE> delete pvc mongodb-volume-flame-node-mongodb-0
```

## Proxies

If your server is behind a proxy i.e. all traffic is routed through a specific address and/or port, then the FLAME Node
needs to be configured to use the same proxy for its requests.

An easy way to tell if a proxy is configured on your machine is to run `echo $HTTP_PROXY` or check the
`/etc/environment` file while logged into the server. If any of the `HTTP_PROXY`, `HTTPS_PROXY`, `http_proxy`, or
`https_proxy` variables are populated, then the machine is likely behind a proxy and this address needs to be added to
the `my-values.yaml` file as shown here:

```yaml
expose:
    type: "ingress"
    hostname: https://your.node.ui.domain.com

hub:
    auth:
        clientId: <Client ID>
        clientSecret: <Client Secret>
    crypto:
        privateKey: |
            -----BEGIN PRIVATE KEY-----
            myExamplePrivateKey
            -----END PRIVATE KEY-----

proxy:
    httpProxy: "http://my.example.proxy.de:3128"
    httpsProxy: "http://my.example.proxy.de:3128"
    noProxy: "10.0.0.0/8,192.168.0.0/16,127.0.0.1,172.16.0.0/16,.svc,localhost,.cluster.local"
```

The `NO_PROXY`/`no_proxy` domains will depend on your kubernetes distribution and your server configuration, please
check your kubernetes distribution's documentation for suggested values. It is highly recommended that you add the DNS A
record to the `noProxy` value for the cluster in which you are deploying the FLAME Node. The name for this record takes
the form of `<cluster-domain>` and by default is equal to `.cluster.local`.

### Proxy Credentials in a Secret

If your proxy URL contains credentials (e.g. `http://user:pass@proxy.example.de:3128`), you can keep them out of your
values file by storing them in an existing Secret with the keys `httpProxy` and `httpsProxy`. To keep the credentials
out of your shell history, write each proxy URL into a file named after its key (e.g. with an editor), create the
Secret from the files and delete them afterwards:

```bash
umask 077   # files created from now on are readable only by you
# write the proxy URL into the files httpProxy and httpsProxy, then:
kubectl create secret generic my-proxy-secret --from-file=httpProxy --from-file=httpsProxy
rm httpProxy httpsProxy
```

```yaml
proxy:
    existingSecret: "my-proxy-secret"
    noProxy: "10.0.0.0/8,192.168.0.0/16,127.0.0.1,172.16.0.0/16,.svc,localhost,.cluster.local"
```

When `proxy.existingSecret` is set, `proxy.httpProxy` and `proxy.httpsProxy` are ignored.

## Image Registry Mirror

By default, the node's images are pulled from `ghcr.io`, `docker.io` and `quay.io`. If your servers may only pull from
an internal registry (e.g. a Harbor mirror), set `global.imageRegistry` to the registry including its project:

```yaml
global:
    imageRegistry: harbor.example.org/node-images
```

This applies to the FLAME services, their init containers, the analysis containers started by the Pod Orchestrator and
SeaweedFS. The mirror must keep the upstream path of each image (e.g. `ghcr.io/privateaim/node-ui` becomes
`harbor.example.org/node-images/privateaim/node-ui`, and Docker Hub images such as `busybox` become
`.../library/busybox`).

The other sub-charts (Kong, PostgreSQL, VictoriaLogs, Vector, Blaze) have their own image settings. The
`values_harbor.yaml` file in the [helm repository](https://github.com/PrivateAIM/helm/blob/master/charts/flame-node/values_harbor.yaml)
sets all of them for the PrivateAIM Harbor and can serve as a template for your own mirror:

```bash
helm install flame-node flame/flame-node -f values_harbor.yaml -f my-values.yaml
```

## Additional Certificate Authority (CA) Certificates

Some locations may have additional, self-signed SSL/TLS certificates that they use for monitoring web traffic on their
servers. In this case, problems can occur that premature SSL termination occurs and the node services cannot communicate
with the Hub. To avoid this, these self-signed CA certificates need to be provided to the node during deployment. This
can be done by providing the CA files either:

1. In the `helm/charts/flame-node/certs` directory and installing using a local version of the helm chart
2. Using a pre-defined kubernetes ConfigMap that provides the information under a key labeled `certs.pem`

### Using the `certs` Directory

By cloning the [helm repository](https://github.com/PrivateAIM/helm), one can provide the CA PEM files in the
`helm/charts/flame-node/certs` directory and then perform a `helm install` using the modified local helm chart, and the
files will automatically be imported as a ConfigMap and provided to the necessary services. The CA certificates need to
be in PEM format (i.e. `*.pem`) and ideally, they are all concatenated into a single file. If there are multiple files,
place them all (in order) in the
`certs/` folder, and the deployment will automatically concatenate them for you. In the example below, a user copies
their institution's self-signed CA certificate into the `certs/` directory and names it `myCA.pem`

```bash
├── CHANGELOG.md
├── charts
│   ├── flame-node
│   │   ├── 0_setup.sh
│   │   ├── certs
│   │   │   └── myCA.pem  <-- Custom CA file
│   │   ├── Chart.lock
│   │   ├── charts
│   │   ├── Chart.yaml
│   │   ├── flame-node-data-store
│   │   ├── templates
│   │   ├── values_min.yaml
│   │   ├── values_test.yaml
│   │   └── values.yaml
│   └── third-party
└── README.md
```

### Using a Pre-Defined ConfigMap

Similar to how one can create a kubernetes Secret and provide that to the `values.yaml`, one can also create a custom
ConfigMap containing the certificate and use that instead. The certificate must be named `certs.pem` and if you have
multiple self-signed certificates to provide, they must all be concatenated into that one file.

Now, create your custom ConfigMap (in this example it is named `my-certs`) using that file:

```bash
kubectl create configmap my-certs --from-file=/path/to/certs.pem
```

Then must edit your `my-values.yaml` to include this new ConfigMap name:

```yaml
certificateConfigMap: "my-certs"
```

Your `my-values.yaml` can then be used during deployment to provide the certificates.

## Storage Class Definitions

Because several services in this helm chart need to store long-term data, they will request storage space via a
persistent volume claim (PVC) using the default storage class defined in your kubernetes cluster. If you want to specify
which storage class these services use (e.g. longhorn), here is a minimal example for your `my-values.yaml`
file:

```yaml
# Shared node service database
postgresql:
    storage:
        className: longhorn

# Kong gateway database
kong-postgresql:
    storage:
        className: longhorn

# Message broker (subscriptions of the running analyses)
messageBroker:
    persistence:
        storageClass: longhorn

# S3 object store backing the storage service
seaweedfs:
    allInOne:
        data:
            storageClass: longhorn

# Log storage (only rendered when victorialogs.enabled: true)
victorialogs:
    server:
        persistentVolume:
            storageClassName: longhorn


# The following are only when dataStore.enabled: true
dataStore:
    enabled: true
    # Blaze FHIR store
    blaze:
        persistence:
            storageClassName: longhorn

    # Dummy S3 store
    seaweedfs:
        allInOne:
            data:
                storageClass: longhorn
```

### Using an External S3 for the Storage Service

The storage service keeps local results and checkpoints of analyses in an S3 bucket. By default, it uses the bundled
SeaweedFS instance. To use your own S3-compatible storage instead, disable SeaweedFS and point the storage service at
your instance:

```yaml
seaweedfs:
    enabled: false

storageService:
    s3:
        endpoint: s3.example.org:9000  # host(:port), without http:// or https://
        tls:
            enabled: true
        bucket: flame
        existingSecret: my-s3-secret   # or set accessKey/secretKey directly
```

The bucket must already exist and be writable with the given credentials. The Secret must contain the keys
`accessKey` and `secretKey`. As with the proxy credentials, create it from files so the keys do not end up in your shell
history:

```bash
umask 077
# write the access key into the file accessKey and the secret key into the file secretKey, then:
kubectl create secret generic my-s3-secret --from-file=accessKey --from-file=secretKey
rm accessKey secretKey
```

::: warning Switching an existing node
The objects in the bundled SeaweedFS (bucket `flame`) are not moved to the new bucket. If the node has analyses whose
local results or checkpoints you still need, copy them before you switch: port-forward
`svc/<RELEASENAME>-seaweedfs-all-in-one` (port 8333), copy the bucket with an S3 client (e.g. `rclone sync` or
`aws s3 sync`) using the credentials from the `<RELEASENAME>-seaweedfs-s3-secret` Secret, and compare the object lists
of both buckets before upgrading. The SeaweedFS volume is kept when SeaweedFS is disabled, so the old data stays
available until you delete it.
:::

### Creating a Storage Class

There are multiple reasons why you may want to create a new storage class in your kubernetes cluster such as delineating
fast (SSD) vs slow (HDD) storage pools, different provisioners or binding modes, or for implementing encryption. For
more information on how to set up a specialized storage class on your cluster, see the
[official kubernetes documentation](https://kubernetes.io/docs/concepts/storage/storage-classes/)

## Deploying without a Domain Name

It is highly recommended to deploy the FLAME Node using a domain or hostname that is configured within your
institution's DNS or proxy. However, there may be circumstances in which you want to deploy the software without
providing an accessible domain or hostname. In such cases, there are a couple of options for configuring the FLAME Node
such that you can still access the Node UI.

1. Those with access to the server running the services
   can [port forward](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_port-forward/) the individual
   containers for each of the services and access them in their browser using the forwarded ports
2. On one or multiple machines, manually map the IP address of the FLAME Node server to a hostname

### Port Forward

#### Disable Routing

When deploying the FLAME node without a hostname, the values file must be configured to disable routing for the
services:

```yaml
expose:
    type: "none"
    hostname:

hub:
    auth:
        clientId: <Client ID>
        clientSecret: <Client Secret>
    crypto:
        privateKey: |
            -----BEGIN PRIVATE KEY-----
            myExamplePrivateKey
            -----END PRIVATE KEY-----
```

Be sure to still populate the `clientID` and `clientSecret` with the credentials obtained from the Hub as well as the
private key for the result service.

#### Accessing the Services

Once you have deployed the FLAME Node with routing disabled, two services need to be port-forwarded:

- Node UI
- Hub Adapter

##### Get the Service Names

Depending on what the helm deployment was named, the service names will vary. In our example above, we used
`flame-node` for the release name so each of the services will have this as a prefix.

Get a list of currently running services (and their names) with

```bash
kubectl get svc
```

![services.png](/images/installation/services.png)

##### Port Forward the Services

Using the names obtained in the previous section, we can forward the ports these services are using to the same ports on
our local machine:

```bash
kubectl port-forward svc/flame-node-node-ui-service 3000:3000 & \
kubectl port-forward svc/flame-node-hub-adapter-service 5000:5000
```

Now you can access these services in your browser. For example, to access the Node UI, open a browser and navigate to
`http://localhost:3000`.

### Map a Hostname

It is possible to override a DNS entry by manually mapping an IP address to a hostname or URL in your local `hosts`
file. On Unix systems, this file is often located at `/etc/hosts` and on Windows it can be found at
`C:\windows\system32\drivers\etc\hosts`. If you choose to do this, only the machines with this manual configuration will
be able to access the Node UI.

No special configuration is needed for this: the node services authenticate against the Hub, not against the node's
own hostname, so they do not need to resolve it. The only exception are the sign-in and sign-out events, which the
Node UI server reports to the Hub Adapter via the hostname; these are not recorded in this setup.

Configure the node as though a FQDN is being used, including enabling routing and providing the locally resolvable
hostname. Your `my-values.yaml` should look similar to this:

```yaml
expose:
    type: "ingress"
    hostname: http://your.locally.resolvable.hostname

hub:
    auth:
        clientId: <Client ID>
        clientSecret: <Client Secret>
    crypto:
        privateKey: |
            -----BEGIN PRIVATE KEY-----
            myExamplePrivateKey
            -----END PRIVATE KEY-----
```

## ArgoCD & Secrets

The Node helm chart is not fully compatible with some continuous deployment (CD) software, such as ArgoCD. There are
certain helm functions that the software is unable to execute. While the node may initially successfully deploy and
operate, any changes to the values file or upgrading the chart version can result in the services beginning to crash due
to "incorrect" credentials. This is due to how the node helm chart manages credentials using kubernetes Secrets and how
it fetches them between updates/upgrades.

To ensure consistency between updates when using a CD software to manage your helm deployments, all secrets must be
generated prior to deployment and set in your values file. These secrets can be externally managed, but they must be
made available in the same namespace that the node helm chart is deployed in.

Here is an overview of the secrets that need to be generated prior to deployment:

| Secret                                   | Purpose                                                                                                                          |
|------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------|
| \<RELEASENAME>-hub-client-secret         | Node client credentials for fetching data from the Hub (`hub.auth.existingSecret`)                                               |
| \<RELEASENAME>-ecdh-private-key-secret   | Private key for encrypting messages to the Hub (`hub.crypto.existingSecret`)                                                     |
| \<RELEASENAME>-postgres-credentials      | Credentials for the PostgresDB instance used by the Node services                                                                |
| \<RELEASENAME>-kong-postgres-credentials | Credentials for the PostgresDB instance used by the Kong subchart                                                                |
| \<RELEASENAME>-node-ui-secret            | Secret the Node UI uses to encrypt its session cookies (`ui.nuxtAuthExistingSecret`)                                             |
| \<RELEASENAME>-seaweedfs-s3-secret       | S3 credentials for the bundled SeaweedFS (default). Not needed if an [external S3](#using-an-external-s3-for-the-storage-service) is used |
| \<RELEASENAME>-storage-s3-secret         | Credentials for an [external S3](#using-an-external-s3-for-the-storage-service) (`storageService.s3.existingSecret`), only if one is used |

::: info Secret Names
The names above are suggestions: you can choose any name, as long as your values file references it. Including the
release name (e.g. `my-node-ecdh-private-key-secret` for the release "my-node") avoids collisions when several
releases share a namespace. If you do not set them, the chart creates the PostgreSQL secrets under the fixed names
`postgres-credentials-secret` and `postgres-kong-credentials-secret`.
:::

### Pregenerating Secrets

Secrets can be created in multiple ways: using `kubectl create secret`, using a kubernetes template containing the
secrets, or through an external secret manager such as Vault.

#### Secrets Template

Example kubernetes template file containing secrets to be generated before node deployment:

```yaml
apiVersion: v1
kind: Secret
metadata:
    name: <RELEASENAME>-ecdh-private-key-secret
    namespace: <NAMESPACE>
type: Opaque
data:
    private_key.pem: <BASE 64 ENCODED VALUE>

---

apiVersion: v1
kind: Secret
metadata:
    name: <RELEASENAME>-hub-client-secret
    namespace: <NAMESPACE>
type: Opaque
data:
    clientSecret: <BASE 64 ENCODED VALUE>

---

apiVersion: v1
kind: Secret
metadata:
    name: <RELEASENAME>-postgres-credentials
    namespace: <NAMESPACE>
type: Opaque
data:
    superPassword: <BASE 64 ENCODED VALUE>
    DB_USER: <BASE 64 ENCODED VALUE>
    DB_PASSWORD: <BASE 64 ENCODED VALUE>
    DB_DATABASE: <BASE 64 ENCODED VALUE>

---

apiVersion: v1
kind: Secret
metadata:
    name: <RELEASENAME>-kong-postgres-credentials
    namespace: <NAMESPACE>
type: Opaque
data:
    superPassword: <BASE 64 ENCODED VALUE>
    kongDbUser: <BASE 64 ENCODED VALUE>
    kongDbPassword: <BASE 64 ENCODED VALUE>
    kongDbName: <BASE 64 ENCODED VALUE>

---

apiVersion: v1
kind: Secret
metadata:
    name: <RELEASENAME>-node-ui-secret
    namespace: <NAMESPACE>
type: Opaque
data:
    nuxtAuthSecret: <BASE 64 ENCODED VALUE> # e.g. the output of `openssl rand -base64 32`

---

apiVersion: v1
kind: Secret
metadata:
    name: <RELEASENAME>-seaweedfs-s3-secret
    namespace: <NAMESPACE>
type: Opaque
data:
    admin_access_key_id: <BASE 64 ENCODED VALUE>
    admin_secret_access_key: <BASE 64 ENCODED VALUE>
    seaweedfs_s3_config: <BASE 64 ENCODED VALUE> # See "SeaweedFS Config Format" info below

```

::: tip SeaweedFS Config Format
The seaweedfs_s3_config value must be a JSON string following this structure:

``` json
{"identities": [{"name": "admin", "credentials": [{"accessKey": "key1", "secretKey": "sec1"}], "actions": ["Admin", "Read", "Write"]}]} 
```

This entire JSON string must be base64-encoded before being inserted into the Secret.
:::

#### Values File Containing Pregenerated Secrets

Example of a values file making use of the pregenerated secrets:

```yaml
hub:
    auth:
        userRealm: <User Realm>
        clientId: <Client ID>
        existingSecret: <RELEASENAME>-hub-client-secret
    crypto:
        existingSecret: <RELEASENAME>-ecdh-private-key-secret

ui:
    nuxtAuthExistingSecret: <RELEASENAME>-node-ui-secret

# Secrets
kong:
    env:
        pg_database:
            valueFrom:
                secretKeyRef:
                    name: <RELEASENAME>-kong-postgres-credentials
                    key: kongDbName
        pg_user:
            valueFrom:
                secretKeyRef:
                    name: <RELEASENAME>-kong-postgres-credentials
                    key: kongDbUser
        pg_password:
            valueFrom:
                secretKeyRef:
                    name: <RELEASENAME>-kong-postgres-credentials
                    key: kongDbPassword

postgresql:
    settings:
        existingSecret: <RELEASENAME>-postgres-credentials
    userDatabase:
        existingSecret: <RELEASENAME>-postgres-credentials

kong-postgresql:
    settings:
        existingSecret: <RELEASENAME>-kong-postgres-credentials
    userDatabase:
        existingSecret: <RELEASENAME>-kong-postgres-credentials

seaweedfs:
    s3:
        existingConfigSecret: <RELEASENAME>-seaweedfs-s3-secret
    allInOne:
        s3:
            existingConfigSecret: <RELEASENAME>-seaweedfs-s3-secret
```

## Node Data Stores

FLAME supports two types of data stores:

- **FHIR Server**: Used for working directly with patient records in the standardized FHIR format.

- **Object Storage (S3)**: Used for structured files such as CSV or Parquet. If your data is not in a FHIR server but exists as files, an S3-compatible bucket is used.

Data stores are not configured within the Helm chart. Instead, the Node Admin provides the necessary connection details directly in the Node UI during the data store setup (see [Creating a Data Store](/guide/admin/data-store-management#creating-a-data-store)).

### (Optional) Dummy Data Stores for Testing

The `flame-node` helm chart includes the `flame-node-data-store` subchart which can be used to deploy a FHIR server
(blaze) and/or an S3 server (SeaweedFS) in addition to the node software components. These servers can store data that
can be used for running analyses. Ideally, these are used only for development and testing purposes.

You can enable these services through your `my-values.yaml` file:

```yaml
dataStore:
    enabled: true
    seaweedfs:
        admin:
            secret:
                adminUser: "<username>"
                adminPassword: "<password>"
```

::: warning
The bundled dummy data stores are not production-ready. They are not configured for high availability and do not include automated backup mechanisms. Any data stored in these bundled services is at risk of permanent loss. Do not use these for real patient data or critical research datasets.
:::

### Production Setup

The FLAME Node helm chart does not provide production-grade data store servers. For production use, a professional FHIR server or S3-compatible storage must be installed and managed independently of the helm chart.
